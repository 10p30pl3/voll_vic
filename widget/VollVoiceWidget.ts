import { WIDGET_STYLES } from './styles.js';
import type {
  ConnectionState,
  ProviderId,
  STSProviderClient,
  TranscriptItem,
  VoiceMode,
  WidgetConfig,
} from './types.js';
import { OpenAIRealtimeClient } from './providers/openai.js';
import { ElevenLabsClient } from './providers/elevenlabs.js';
import { InworldRealtimeClient } from './providers/inworld.js';
import { DemoRealtimeClient } from './providers/demo.js';

const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: 'OpenAI Realtime',
  elevenlabs: 'ElevenLabs',
  inworld: 'Inworld AI',
  demo: 'Modo Demo',
};

const MIC_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`;
const MIC_OFF_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`;
const PHONE_OFF_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="22" x2="2" y1="2" y2="22"/></svg>`;
const CLOSE_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/></svg>`;

export class VollVoiceWidgetElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return [
      'api-base',
      'provider',
      'title',
      'subtitle',
      'greeting',
      'position',
      'offset-bottom',
      'offset-side',
      'accent-color',
      'agent-id',
      'voice',
      'model',
      'show-provider-badge',
    ];
  }

  private shadow: ShadowRoot;
  private isOpen = false;
  private connectionState: ConnectionState = 'idle';
  private voiceMode: VoiceMode = 'idle';
  private isMuted = false;
  private client: STSProviderClient | null = null;
  private transcripts: TranscriptItem[] = [];
  private errorMessage = '';
  private callStartedAt: number | null = null;
  private timerInterval: ReturnType<typeof setInterval> | null = null;

  // Waveform state
  private audioLevel = 0;
  private audioSource: 'input' | 'output' = 'input';
  private waveRafId: number | null = null;
  private wavePhase = 0;

  // DOM refs
  private panelEl!: HTMLDivElement;
  private launcherEl!: HTMLButtonElement;
  private launcherLabelEl!: HTMLSpanElement;
  private titleEl!: HTMLHeadingElement;
  private subtitleTextEl!: HTMLSpanElement;
  private providerChipEl!: HTMLSpanElement;
  private avatarStatusEl!: HTMLSpanElement;
  private statusDotEl!: HTMLSpanElement;
  private statusTextEl!: HTMLSpanElement;
  private timerEl!: HTMLSpanElement;
  private errorEl!: HTMLDivElement;
  private transcriptEl!: HTMLDivElement;
  private actionsEl!: HTMLDivElement;
  private textFormEl!: HTMLFormElement;
  private textInputEl!: HTMLInputElement;
  private canvasEl!: HTMLCanvasElement;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
    this.renderInitial();
  }

  connectedCallback(): void {
    this.applyConfigToDom();
    this.startWaveLoop();
  }

  disconnectedCallback(): void {
    this.stopWaveLoop();
    this.stopCallTimer();
    void this.client?.disconnect();
  }

  attributeChangedCallback(): void {
    this.applyConfigToDom();
  }

  public getConfig(): WidgetConfig {
    const rawProvider = (this.getAttribute('provider') || 'openai').toLowerCase();
    const provider: ProviderId =
      rawProvider === 'elevenlabs' || rawProvider === 'inworld' || rawProvider === 'demo'
        ? rawProvider
        : 'openai';

    const position =
      this.getAttribute('position') === 'bottom-left' ? 'bottom-left' : 'bottom-right';

    return {
      apiBase: (this.getAttribute('api-base') || window.location.origin).replace(/\/+$/, ''),
      provider,
      title: this.getAttribute('title') || 'Fale com a Viny',
      subtitle: this.getAttribute('subtitle') || 'IA de Voz · Voll Solutions',
      greeting:
        this.getAttribute('greeting') ||
        'Olá! Sou a Viny, assistente de voz da Voll Solutions. Como posso ajudar sua empresa hoje?',
      position,
      offsetBottom: Number(this.getAttribute('offset-bottom') || 24),
      offsetSide: Number(this.getAttribute('offset-side') || 24),
      accentColor: this.getAttribute('accent-color') || '#0b63f6',
      agentId: this.getAttribute('agent-id') || undefined,
      voice: this.getAttribute('voice') || undefined,
      model: this.getAttribute('model') || undefined,
      showProviderBadge: this.getAttribute('show-provider-badge') !== 'false',
    };
  }

  public open(): void {
    this.isOpen = true;
    this.panelEl.classList.add('is-open');
    this.launcherEl.setAttribute('aria-expanded', 'true');
  }

  public close(): void {
    this.isOpen = false;
    this.panelEl.classList.remove('is-open');
    this.launcherEl.setAttribute('aria-expanded', 'false');
  }

  public async startCall(): Promise<void> {
    if (this.connectionState === 'connecting' || this.connectionState === 'connected') return;
    this.open();
    this.setError('');
    this.isMuted = false;

    const cfg = this.getConfig();
    const callbacks = {
      onStateChange: (state: ConnectionState) => {
        this.connectionState = state;
        if (state === 'connected') {
          this.startCallTimer();
        } else if (state === 'idle' || state === 'error') {
          this.stopCallTimer();
        }
        this.syncStateUI();
      },
      onModeChange: (mode: VoiceMode) => {
        this.voiceMode = mode;
        this.syncStateUI();
      },
      onTranscript: (item: TranscriptItem) => {
        this.upsertTranscript(item);
      },
      onAudioLevel: (level: number, source: 'input' | 'output') => {
        this.audioLevel = level;
        this.audioSource = source;
      },
      onError: (msg: string) => {
        this.setError(msg);
      },
    };

    switch (cfg.provider) {
      case 'elevenlabs':
        this.client = new ElevenLabsClient(cfg, callbacks);
        break;
      case 'inworld':
        this.client = new InworldRealtimeClient(cfg, callbacks);
        break;
      case 'demo':
        this.client = new DemoRealtimeClient(cfg, callbacks);
        break;
      case 'openai':
      default:
        this.client = new OpenAIRealtimeClient(cfg, callbacks);
        break;
    }

    await this.client.connect();
  }

  public async endCall(): Promise<void> {
    const active = this.client;
    this.client = null;
    if (active) {
      await active.disconnect();
    }
    this.connectionState = 'idle';
    this.voiceMode = 'idle';
    this.isMuted = false;
    this.stopCallTimer();
    this.syncStateUI();
  }

  private renderInitial(): void {
    const style = document.createElement('style');
    style.textContent = WIDGET_STYLES;

    const root = document.createElement('div');
    root.className = 'voll-root';
    root.innerHTML = `
      <section class="voll-panel" role="dialog" aria-label="Assistente de voz Voll Solutions">
        <header class="voll-header">
          <div class="voll-header-left">
            <div class="voll-avatar" aria-hidden="true">
              V
              <span class="voll-avatar-status"></span>
            </div>
            <div class="voll-title-group">
              <h2 class="voll-title"></h2>
              <p class="voll-subtitle">
                <span class="voll-subtitle-text"></span>
                <span class="voll-provider-chip"></span>
              </p>
            </div>
          </div>
          <button type="button" class="voll-icon-btn voll-close-btn" aria-label="Minimizar janela">
            ${CLOSE_ICON}
          </button>
        </header>

        <div class="voll-stage">
          <canvas class="voll-wave-canvas" width="336" height="56"></canvas>
          <div class="voll-stage-meta">
            <span class="voll-status-label">
              <span class="voll-status-dot"></span>
              <span class="voll-status-text">Pronto para conversar</span>
            </span>
            <span class="voll-timer">00:00</span>
          </div>
        </div>

        <div class="voll-error" role="alert"></div>

        <div class="voll-transcript" aria-live="polite">
          <div class="voll-empty">
            <strong>Atendimento por voz em tempo real</strong>
            Clique abaixo para conversar por áudio direto pelo navegador com nossa IA de voz.
          </div>
        </div>

        <footer class="voll-footer">
          <div class="voll-call-actions"></div>
          <form class="voll-text-form">
            <input
              type="text"
              class="voll-text-input"
              placeholder="Ou digite uma mensagem na chamada..."
              autocomplete="off"
            />
            <button type="submit" class="voll-send-btn">Enviar</button>
          </form>
          <div class="voll-powered">WebRTC nativo · Voll Solutions</div>
        </footer>
      </section>

      <button type="button" class="voll-launcher" aria-expanded="false">
        <span class="voll-launcher-icon">
          ${MIC_ICON}
          <span class="voll-launcher-dot"></span>
        </span>
        <span class="voll-launcher-label">Fale com a Viny</span>
      </button>
    `;

    this.shadow.append(style, root);

    this.panelEl = root.querySelector('.voll-panel') as HTMLDivElement;
    this.launcherEl = root.querySelector('.voll-launcher') as HTMLButtonElement;
    this.launcherLabelEl = root.querySelector('.voll-launcher-label') as HTMLSpanElement;
    this.titleEl = root.querySelector('.voll-title') as HTMLHeadingElement;
    this.subtitleTextEl = root.querySelector('.voll-subtitle-text') as HTMLSpanElement;
    this.providerChipEl = root.querySelector('.voll-provider-chip') as HTMLSpanElement;
    this.avatarStatusEl = root.querySelector('.voll-avatar-status') as HTMLSpanElement;
    this.statusDotEl = root.querySelector('.voll-status-dot') as HTMLSpanElement;
    this.statusTextEl = root.querySelector('.voll-status-text') as HTMLSpanElement;
    this.timerEl = root.querySelector('.voll-timer') as HTMLSpanElement;
    this.errorEl = root.querySelector('.voll-error') as HTMLDivElement;
    this.transcriptEl = root.querySelector('.voll-transcript') as HTMLDivElement;
    this.actionsEl = root.querySelector('.voll-call-actions') as HTMLDivElement;
    this.textFormEl = root.querySelector('.voll-text-form') as HTMLFormElement;
    this.textInputEl = root.querySelector('.voll-text-input') as HTMLInputElement;
    this.canvasEl = root.querySelector('.voll-wave-canvas') as HTMLCanvasElement;

    const closeBtn = root.querySelector('.voll-close-btn') as HTMLButtonElement;
    closeBtn.addEventListener('click', () => this.close());

    this.launcherEl.addEventListener('click', () => {
      if (this.isOpen) {
        this.close();
      } else {
        this.open();
      }
    });

    this.textFormEl.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = this.textInputEl.value.trim();
      if (!value || !this.client) return;
      this.textInputEl.value = '';
      void this.client.sendTextMessage(value);
    });

    this.syncStateUI();
  }

  private applyConfigToDom(): void {
    const cfg = this.getConfig();
    this.style.setProperty('--voll-accent', cfg.accentColor);
    this.style.setProperty('--voll-offset-bottom', `${cfg.offsetBottom}px`);
    this.style.setProperty('--voll-offset-side', `${cfg.offsetSide}px`);

    this.titleEl.textContent = cfg.title;
    this.launcherLabelEl.textContent = cfg.title;
    this.subtitleTextEl.textContent = cfg.subtitle;
    this.providerChipEl.textContent = PROVIDER_LABELS[cfg.provider];
    this.providerChipEl.style.display = cfg.showProviderBadge ? 'inline-flex' : 'none';
  }

  private setError(message: string): void {
    this.errorMessage = message;
    this.errorEl.textContent = message;
    this.errorEl.classList.toggle('is-visible', Boolean(message));
  }

  private upsertTranscript(item: TranscriptItem): void {
    const idx = this.transcripts.findIndex((entry) => entry.id === item.id);
    if (idx >= 0) {
      this.transcripts[idx] = item;
    } else {
      this.transcripts.push(item);
    }
    this.renderTranscript();
  }

  private renderTranscript(): void {
    if (this.transcripts.length === 0) {
      this.transcriptEl.innerHTML = `
        <div class="voll-empty">
          <strong>Atendimento por voz em tempo real</strong>
          Clique abaixo para conversar por áudio direto pelo navegador com nossa IA de voz.
        </div>
      `;
      return;
    }

    this.transcriptEl.innerHTML = '';
    for (const entry of this.transcripts) {
      const bubble = document.createElement('div');
      bubble.className = `voll-msg ${entry.role}`;

      const roleLabel = document.createElement('span');
      roleLabel.className = 'voll-msg-role';
      roleLabel.textContent = entry.role === 'user' ? 'Você' : 'Viny · Voll';

      const body = document.createElement('span');
      body.textContent = entry.text;

      bubble.append(roleLabel, body);
      this.transcriptEl.append(bubble);
    }

    this.transcriptEl.scrollTop = this.transcriptEl.scrollHeight;
  }

  private syncStateUI(): void {
    const isConnected = this.connectionState === 'connected';
    const isConnecting = this.connectionState === 'connecting';

    this.launcherEl.classList.toggle('is-live', isConnected);
    this.avatarStatusEl.className = `voll-avatar-status ${this.connectionState}`;

    let statusText = 'Pronto para conversar';
    let dotClass = '';
    if (isConnecting) {
      statusText = 'Conectando WebRTC...';
      dotClass = 'connecting';
    } else if (isConnected) {
      if (this.isMuted) {
        statusText = 'Microfone silenciado';
        dotClass = '';
      } else if (this.voiceMode === 'speaking') {
        statusText = 'Viny está falando...';
        dotClass = 'speaking';
      } else if (this.voiceMode === 'thinking') {
        statusText = 'Processando resposta...';
        dotClass = 'thinking';
      } else {
        statusText = 'Ouvindo você...';
        dotClass = 'listening';
      }
    }

    this.statusTextEl.textContent = statusText;
    this.statusDotEl.className = `voll-status-dot ${dotClass}`;
    this.textFormEl.classList.toggle('is-visible', isConnected);

    this.actionsEl.innerHTML = '';
    if (!isConnected && !isConnecting) {
      const startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'voll-btn-primary';
      startBtn.innerHTML = `${MIC_ICON}<span>Iniciar conversa por voz</span>`;
      startBtn.addEventListener('click', () => void this.startCall());
      this.actionsEl.append(startBtn);
    } else if (isConnecting) {
      const loadingBtn = document.createElement('button');
      loadingBtn.type = 'button';
      loadingBtn.className = 'voll-btn-primary';
      loadingBtn.disabled = true;
      loadingBtn.textContent = 'Estabelecendo chamada...';
      this.actionsEl.append(loadingBtn);
    } else {
      const muteBtn = document.createElement('button');
      muteBtn.type = 'button';
      muteBtn.className = `voll-btn-secondary ${this.isMuted ? 'is-muted' : ''}`;
      muteBtn.innerHTML = `${this.isMuted ? MIC_OFF_ICON : MIC_ICON}<span>${this.isMuted ? 'Ativar' : 'Mudo'}</span>`;
      muteBtn.addEventListener('click', () => {
        this.isMuted = !this.isMuted;
        this.client?.setMuted(this.isMuted);
        this.syncStateUI();
      });

      const endBtn = document.createElement('button');
      endBtn.type = 'button';
      endBtn.className = 'voll-btn-danger';
      endBtn.innerHTML = `${PHONE_OFF_ICON}<span>Encerrar chamada</span>`;
      endBtn.addEventListener('click', () => void this.endCall());

      this.actionsEl.append(muteBtn, endBtn);
    }
  }

  private startCallTimer(): void {
    this.stopCallTimer();
    this.callStartedAt = Date.now();
    this.timerEl.textContent = '00:00';
    this.timerInterval = setInterval(() => {
      if (!this.callStartedAt) return;
      const elapsedSec = Math.floor((Date.now() - this.callStartedAt) / 1000);
      const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
      const secs = String(elapsedSec % 60).padStart(2, '0');
      this.timerEl.textContent = `${mins}:${secs}`;
    }, 500);
  }

  private stopCallTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.callStartedAt = null;
    this.timerEl.textContent = '00:00';
  }

  private startWaveLoop(): void {
    if (this.waveRafId !== null) return;
    const ctx = this.canvasEl.getContext('2d');
    if (!ctx) return;

    const bars = 28;
    const render = () => {
      const w = this.canvasEl.width;
      const h = this.canvasEl.height;
      ctx.clearRect(0, 0, w, h);

      this.wavePhase += this.connectionState === 'connected' ? 0.08 : 0.025;
      const accent = this.getConfig().accentColor;
      const isLive = this.connectionState === 'connected';
      const activeAmp = isLive
        ? Math.max(0.14, this.audioLevel)
        : this.connectionState === 'connecting'
          ? 0.22
          : 0.06;

      const gap = 4;
      const barWidth = (w - gap * (bars - 1)) / bars;
      const centerY = h / 2;

      for (let i = 0; i < bars; i += 1) {
        const norm = i / (bars - 1);
        const envelope = Math.sin(norm * Math.PI);
        const wave = Math.sin(this.wavePhase + i * 0.45) * 0.5 + 0.5;
        const barH = Math.max(4, (6 + wave * (h - 14) * activeAmp) * (0.35 + 0.65 * envelope));
        const x = i * (barWidth + gap);
        const y = centerY - barH / 2;

        ctx.fillStyle = isLive
          ? this.audioSource === 'output'
            ? accent
            : '#16a34a'
          : '#cbd5e1';

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, barWidth / 2);
        ctx.fill();
      }

      this.waveRafId = requestAnimationFrame(render);
    };

    this.waveRafId = requestAnimationFrame(render);
  }

  private stopWaveLoop(): void {
    if (this.waveRafId !== null) {
      cancelAnimationFrame(this.waveRafId);
      this.waveRafId = null;
    }
  }
}
