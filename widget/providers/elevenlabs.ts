import { Conversation } from '@elevenlabs/client';
import type { STSProviderClient, STSSessionCallbacks, WidgetConfig } from '../types.js';
import { uid } from './base.js';

interface ElevenLabsTokenPayload {
  conversationToken: string;
  agentId: string;
  error?: string;
}

export class ElevenLabsClient implements STSProviderClient {
  readonly provider = 'elevenlabs' as const;

  private config: WidgetConfig;
  private callbacks: STSSessionCallbacks;
  private conversation: Awaited<ReturnType<typeof Conversation.startSession>> | null = null;
  private volumeRafId: number | null = null;

  constructor(config: WidgetConfig, callbacks: STSSessionCallbacks) {
    this.config = config;
    this.callbacks = callbacks;
  }

  async connect(): Promise<void> {
    this.callbacks.onStateChange('connecting');

    try {
      const tokenRes = await fetch(`${this.config.apiBase}/api/sts/elevenlabs/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.adminPassword ? { 'X-Admin-Password': this.config.adminPassword } : {}),
        },
        body: JSON.stringify({
          agentId: this.config.agentId || undefined,
        }),
      });

      const tokenData = (await tokenRes.json().catch(() => ({}))) as ElevenLabsTokenPayload;
      if (!tokenRes.ok || !tokenData.conversationToken) {
        throw new Error(tokenData.error || 'Não foi possível obter token WebRTC da ElevenLabs.');
      }

      // Request microphone access upfront for clear browser permission UX
      await navigator.mediaDevices.getUserMedia({ audio: true });

      const conversation = await Conversation.startSession({
        conversationToken: tokenData.conversationToken,
        connectionType: 'webrtc',
        onConnect: () => {
          this.callbacks.onStateChange('connected');
          this.callbacks.onModeChange('listening');
        },
        onDisconnect: () => {
          this.stopVolumeLoop();
          this.conversation = null;
          this.callbacks.onAudioLevel(0, 'input');
          this.callbacks.onModeChange('idle');
          this.callbacks.onStateChange('idle');
        },
        onModeChange: ({ mode }) => {
          this.callbacks.onModeChange(mode === 'speaking' ? 'speaking' : 'listening');
        },
        onMessage: (message) => {
          const role = message.source === 'user' ? 'user' : 'assistant';
          if (message.message?.trim()) {
            this.callbacks.onTranscript({
              id: uid(role === 'user' ? 'usr' : 'ast'),
              role,
              text: message.message.trim(),
              final: true,
              timestamp: Date.now(),
            });
          }
        },
        onError: (error) => {
          const msg = typeof error === 'string' ? error : 'Erro na sessão ElevenLabs WebRTC.';
          this.callbacks.onError(msg);
        },
      });

      this.conversation = conversation;
      this.startVolumeLoop();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao conectar com ElevenLabs.';
      this.callbacks.onError(msg);
      await this.disconnect();
    }
  }

  private startVolumeLoop(): void {
    this.stopVolumeLoop();
    const tick = () => {
      if (!this.conversation) return;
      try {
        const outVol = this.conversation.getOutputVolume?.() ?? 0;
        const inVol = this.conversation.getInputVolume?.() ?? 0;
        if (outVol > 0.03) {
          this.callbacks.onAudioLevel(Math.min(1, outVol * 1.4), 'output');
        } else {
          this.callbacks.onAudioLevel(Math.min(1, inVol * 1.4), 'input');
        }
      } catch {
        // ignore volume polling errors
      }
      this.volumeRafId = requestAnimationFrame(tick);
    };
    this.volumeRafId = requestAnimationFrame(tick);
  }

  private stopVolumeLoop(): void {
    if (this.volumeRafId !== null) {
      cancelAnimationFrame(this.volumeRafId);
      this.volumeRafId = null;
    }
  }

  setMuted(muted: boolean): void {
    this.conversation?.setMicMuted(muted);
  }

  async sendTextMessage(text: string): Promise<void> {
    if (!this.conversation) return;
    this.callbacks.onTranscript({
      id: uid('usr'),
      role: 'user',
      text,
      final: true,
      timestamp: Date.now(),
    });
    this.conversation.sendUserMessage(text);
    this.callbacks.onModeChange('thinking');
  }

  async disconnect(): Promise<void> {
    this.stopVolumeLoop();
    const active = this.conversation;
    this.conversation = null;
    if (active) {
      try {
        await active.endSession();
      } catch {
        // ignore
      }
    }
    this.callbacks.onAudioLevel(0, 'input');
    this.callbacks.onModeChange('idle');
    this.callbacks.onStateChange('idle');
  }
}
