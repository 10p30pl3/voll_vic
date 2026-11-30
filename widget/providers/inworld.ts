import type { STSProviderClient, STSSessionCallbacks, WidgetConfig } from '../types.js';
import { AudioLevelMonitor, uid, waitForIceGathering } from './base.js';

interface InworldTokenPayload {
  token: string;
  expirationTime: string | null;
  iceServers: RTCIceServer[];
  callsUrl: string;
  llmModel: string;
  ttsModel: string;
  voice: string;
  instructions: string;
  error?: string;
}

export class InworldRealtimeClient implements STSProviderClient {
  readonly provider = 'inworld' as const;

  private config: WidgetConfig;
  private callbacks: STSSessionCallbacks;
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private micStream: MediaStream | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private levelMonitor: AudioLevelMonitor | null = null;
  private assistantDraftId: string | null = null;
  private assistantDraftText = '';

  constructor(config: WidgetConfig, callbacks: STSSessionCallbacks) {
    this.config = config;
    this.callbacks = callbacks;
  }

  async connect(): Promise<void> {
    this.callbacks.onStateChange('connecting');

    try {
      const tokenRes = await fetch(`${this.config.apiBase}/api/sts/inworld/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.adminPassword ? { 'X-Admin-Password': this.config.adminPassword } : {}),
        },
        body: JSON.stringify({
          llmModel: this.config.model || undefined,
          voice: this.config.voice || undefined,
          instructions: this.config.instructions || undefined,
        }),
      });

      const cfg = (await tokenRes.json().catch(() => ({}))) as InworldTokenPayload;
      if (!tokenRes.ok || !cfg.token) {
        throw new Error(cfg.error || 'Não foi possível obter token de sessão da Inworld AI.');
      }

      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const pc = new RTCPeerConnection({
        iceServers: Array.isArray(cfg.iceServers) ? cfg.iceServers : [],
      });
      this.pc = pc;

      this.levelMonitor = new AudioLevelMonitor((level, source) => {
        this.callbacks.onAudioLevel(level, source);
      });
      this.levelMonitor.attachInput(this.micStream);

      const audioEl = document.createElement('audio');
      audioEl.autoplay = true;
      audioEl.setAttribute('playsinline', 'true');
      this.audioEl = audioEl;

      pc.ontrack = (event) => {
        const remoteStream = event.streams[0] || new MediaStream([event.track]);
        audioEl.srcObject = remoteStream;
        audioEl.play().catch(() => {});
        this.levelMonitor?.attachOutput(remoteStream);
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
          this.callbacks.onError('Conexão WebRTC com a Inworld AI interrompida.');
          void this.disconnect();
        }
      };

      for (const track of this.micStream.getAudioTracks()) {
        pc.addTrack(track, this.micStream);
      }

      const dc = pc.createDataChannel('oai-events', { ordered: true });
      this.dc = dc;

      dc.onopen = () => {
        this.callbacks.onStateChange('connected');
        this.callbacks.onModeChange('listening');

        dc.send(
          JSON.stringify({
            type: 'session.update',
            session: {
              type: 'realtime',
              model: cfg.llmModel,
              instructions: cfg.instructions,
              output_modalities: ['audio', 'text'],
              audio: {
                input: {
                  turn_detection: {
                    type: 'semantic_vad',
                    eagerness: 'high',
                    create_response: true,
                    interrupt_response: true,
                  },
                },
                output: {
                  model: cfg.ttsModel,
                  voice: cfg.voice,
                },
              },
            },
          })
        );

        if (this.config.greeting) {
          dc.send(
            JSON.stringify({
              type: 'conversation.item.create',
              item: {
                type: 'message',
                role: 'user',
                content: [
                  {
                    type: 'input_text',
                    text: `Cumprimente o visitante em português de forma breve: "${this.config.greeting}"`,
                  },
                ],
              },
            })
          );
          dc.send(JSON.stringify({ type: 'response.create' }));
        }
      };

      dc.onmessage = (event) => {
        this.handleServerEvent(event.data);
      };

      dc.onclose = () => {
        if (this.pc) {
          this.callbacks.onStateChange('idle');
          this.callbacks.onModeChange('idle');
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIceGathering(pc, 3000);

      const localSdp = pc.localDescription?.sdp;
      if (!localSdp) {
        throw new Error('Falha ao gerar SDP offer local.');
      }

      const sdpRes = await fetch(cfg.callsUrl || 'https://api.inworld.ai/v1/realtime/calls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/sdp',
          Authorization: `Bearer ${cfg.token}`,
        },
        body: localSdp,
      });

      if (!sdpRes.ok) {
        const errText = await sdpRes.text().catch(() => '');
        throw new Error(`Falha na troca SDP com Inworld AI (${sdpRes.status}): ${errText}`);
      }

      const answerSdp = await sdpRes.text();
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao conectar com Inworld AI.';
      this.callbacks.onError(msg);
      await this.disconnect();
    }
  }

  private handleServerEvent(raw: string): void {
    let event: Record<string, unknown>;
    try {
      event = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = String(event.type || '');

    if (type === 'input_audio_buffer.speech_started') {
      this.callbacks.onModeChange('listening');
      return;
    }

    if (type === 'input_audio_buffer.speech_stopped') {
      this.callbacks.onModeChange('thinking');
      return;
    }

    if (type === 'conversation.item.input_audio_transcription.completed') {
      const transcript = String(event.transcript || '').trim();
      if (transcript) {
        this.callbacks.onTranscript({
          id: uid('usr'),
          role: 'user',
          text: transcript,
          final: true,
          timestamp: Date.now(),
        });
      }
      return;
    }

    if (
      type === 'response.output_text.delta' ||
      type === 'response.output_audio_transcript.delta' ||
      type === 'response.audio_transcript.delta'
    ) {
      const delta = String(event.delta || '');
      if (!delta) return;
      this.callbacks.onModeChange('speaking');
      if (!this.assistantDraftId) {
        this.assistantDraftId = uid('ast');
        this.assistantDraftText = '';
      }
      this.assistantDraftText += delta;
      this.callbacks.onTranscript({
        id: this.assistantDraftId,
        role: 'assistant',
        text: this.assistantDraftText,
        final: false,
        timestamp: Date.now(),
      });
      return;
    }

    if (
      type === 'response.output_text.done' ||
      type === 'response.output_audio_transcript.done' ||
      type === 'response.audio_transcript.done'
    ) {
      const finalText = String(event.text || event.transcript || this.assistantDraftText).trim();
      if (finalText) {
        this.callbacks.onTranscript({
          id: this.assistantDraftId || uid('ast'),
          role: 'assistant',
          text: finalText,
          final: true,
          timestamp: Date.now(),
        });
      }
      this.assistantDraftId = null;
      this.assistantDraftText = '';
      return;
    }

    if (type === 'response.done' || type === 'output_audio_buffer.stopped') {
      this.callbacks.onModeChange('listening');
      return;
    }

    if (type === 'response.function_call_arguments.done') {
      const name = String(event.name || '');
      const callId = String(event.call_id || '');
      let reason = '';
      try {
        const parsed = JSON.parse(String(event.arguments || '{}')) as { reason?: string };
        reason = parsed.reason || '';
      } catch {
        // ignore
      }

      if (callId && this.dc && this.dc.readyState === 'open') {
        this.dc.send(
          JSON.stringify({
            type: 'conversation.item.create',
            item: {
              type: 'function_call_output',
              call_id: callId,
              output: JSON.stringify({ ok: true, action: name }),
            },
          })
        );
        this.dc.send(JSON.stringify({ type: 'response.create' }));
      }

      if (name === 'transferHuman' || name === 'agendamento') {
        this.callbacks.onToolAction?.('transferHuman', reason);
      } else if (name === 'spam') {
        this.callbacks.onToolAction?.('spam', reason);
      }
      return;
    }

    if (type === 'error') {
      const errObj = event.error as { message?: string } | undefined;
      this.callbacks.onError(errObj?.message || 'Erro retornado pela Inworld AI.');
    }
  }

  setMuted(muted: boolean): void {
    this.micStream?.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
  }

  async sendTextMessage(text: string): Promise<void> {
    if (!this.dc || this.dc.readyState !== 'open') return;
    this.callbacks.onTranscript({
      id: uid('usr'),
      role: 'user',
      text,
      final: true,
      timestamp: Date.now(),
    });
    this.dc.send(
      JSON.stringify({
        type: 'conversation.item.create',
        item: {
          type: 'message',
          role: 'user',
          content: [{ type: 'input_text', text }],
        },
      })
    );
    this.dc.send(JSON.stringify({ type: 'response.create' }));
    this.callbacks.onModeChange('thinking');
  }

  async disconnect(): Promise<void> {
    this.levelMonitor?.stop();
    this.levelMonitor = null;

    this.micStream?.getTracks().forEach((track) => track.stop());
    this.micStream = null;

    if (this.dc) {
      try {
        this.dc.close();
      } catch {
        // ignore
      }
      this.dc = null;
    }

    if (this.pc) {
      try {
        this.pc.close();
      } catch {
        // ignore
      }
      this.pc = null;
    }

    if (this.audioEl) {
      this.audioEl.srcObject = null;
      this.audioEl = null;
    }

    this.assistantDraftId = null;
    this.assistantDraftText = '';
    this.callbacks.onAudioLevel(0, 'input');
    this.callbacks.onModeChange('idle');
    this.callbacks.onStateChange('idle');
  }
}
