import { WIDGET_STYLES } from './styles.js';
import type {
  ConnectionState,
  LeadData,
  ProviderId,
  STSProviderClient,
  TranscriptItem,
  VoiceMode,
  WidgetConfig,
  WidgetView,
} from './types.js';
import { OpenAIRealtimeClient } from './providers/openai.js';
import { ElevenLabsClient } from './providers/elevenlabs.js';
import { InworldRealtimeClient } from './providers/inworld.js';
import { DemoRealtimeClient } from './providers/demo.js';
import { VIC_AVATAR_DATA_URL } from './vicAvatarData.js';
import { fetchGuardStatus, getTurnstileToken, getVisitorId } from './guard.js';

const PHONE_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;

const PHONE_HANGUP_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.956.956 0 0 1-.29-.7c0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28a11.27 11.27 0 0 0-2.67-1.85.996.996 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/></svg>`;

const MIC_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`;

const MIC_OFF_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`;

const WHATSAPP_ICON = `<svg width="20" height="20" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="16" fill="#25D366"/><path d="M22.7 19.2c-.3-.2-2-.98-2.3-1.1-.3-.1-.52-.16-.74.16-.22.33-.86 1.1-1.05 1.32-.2.22-.39.25-.72.08-.33-.16-1.4-.52-2.66-1.65-.98-.88-1.65-1.96-1.84-2.29-.2-.33-.02-.5.14-.67.15-.15.33-.39.5-.58.16-.2.22-.33.33-.55.11-.22.05-.42-.03-.58-.08-.16-.74-1.78-1.02-2.44-.27-.64-.54-.56-.74-.57h-.63c-.22 0-.58.08-.88.41-.3.33-1.16 1.13-1.16 2.76s1.19 3.2 1.35 3.42c.16.22 2.34 3.57 5.66 5 .79.34 1.4.55 1.88.7.79.25 1.52.22 2.09.13.64-.1 1.96-.8 2.24-1.57.27-.77.27-1.43.19-1.57-.08-.14-.3-.22-.63-.39z" fill="#FFFFFF"/></svg>`;

const WHATSAPP_WHITE_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.77 13.97c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.66-.61-2.92-1.26-4.82-4.21-4.97-4.41-.14-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.78-.36h.56c.18 0 .42-.07.66.5.24.58.83 2.03.9 2.18.07.14.12.31.02.5-.1.2-.15.31-.29.48-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.26 1.64 2.04 1.13 1.01 2.08 1.32 2.38 1.47.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.66-.15.27.1 1.7.8 1.99.95.29.15.49.22.56.34.07.12.07.7-.17 1.38z"/></svg>`;

const BACK_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`;

const CLOSE_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

const MINIMIZE_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>`;

const COPY_ICON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

const CHECK_ICON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

interface DaySlot {
  iso: string;
  dayName: string;
  dateLabel: string;
}

const TIME_SLOTS = ['09:30', '11:00', '14:00', '15:30', '17:00', '18:00'];

function buildUpcomingBusinessDays(count = 9): DaySlot[] {
  const days: DaySlot[] = [];
  const weekNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const cursor = new Date();
  let guard = 0;

  while (days.length < count && guard < 30) {
    guard += 1;
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6) {
      const dd = String(cursor.getDate()).padStart(2, '0');
      const mm = String(cursor.getMonth() + 1).padStart(2, '0');
      const yyyy = cursor.getFullYear();
      days.push({
        iso: `${yyyy}-${mm}-${dd}`,
        dayName: weekNames[dow],
        dateLabel: `${dd}/${mm}`,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

export class VollVoiceWidgetElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return [
      'api-base',
      'provider',
      'title',
      'subtitle',
      'call-button-label',
      'greeting',
      'position',
      'offset-bottom',
      'offset-side',
      'accent-color',
      'logo-url',
      'whatsapp-number',
      'schedule-webhook-url',
      'agent-id',
      'voice',
      'model',
      'prompt-id',
      'prompt-version',
      'show-provider-badge',
    ];
  }

  private shadow: ShadowRoot;
  private rootEl!: HTMLDivElement;

  private view: WidgetView = 'launcher';
  private minimized = false;
  private connectionState: ConnectionState = 'idle';
  private voiceMode: VoiceMode = 'idle';
  private isMuted = false;
  private client: STSProviderClient | null = null;
  private transcripts: TranscriptItem[] = [];
  private errorMessage = '';
  private callStartedAt: number | null = null;
  private elapsedFormatted = '00:00';
  /** Duração máxima da chamada (vem do servidor; 0 = sem limite). */
  private maxCallSeconds = 0;
  /** Aviso exibido na tela de WhatsApp (limite atingido, tempo esgotado). */
  private noticeMessage = '';
  private endingForTimeLimit = false;
  private timerInterval: ReturnType<typeof setInterval> | null = null;

  // Audio bar animation
  private audioLevel = 0;
  private waveRafId: number | null = null;
  private wavePhase = 0;

  // Shared lead form state + schedule picker state
  private lead: LeadData = { name: '', email: '', company: '', phone: '' };
  private days: DaySlot[] = buildUpcomingBusinessDays(9);
  private dayPage = 0;
  private selectedDayIso = '';
  private timePage = 0;
  private selectedTime = '14:00';
  private scheduleConfirmed: { day: DaySlot; time: string } | null = null;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
    this.selectedDayIso = this.days[0]?.iso || '';

    const style = document.createElement('style');
    style.textContent = WIDGET_STYLES;
    this.rootEl = document.createElement('div');
    this.rootEl.className = 'voll-root';
    this.shadow.append(style, this.rootEl);
  }

  connectedCallback(): void {
    this.applyCssVars();
    this.render();
    this.startBarLoop();
  }

  disconnectedCallback(): void {
    this.stopBarLoop();
    this.stopCallTimer();
    void this.client?.disconnect();
  }

  attributeChangedCallback(): void {
    this.applyCssVars();
    this.render();
  }

  public getConfig(): WidgetConfig {
    const rawProvider = (this.getAttribute('provider') || 'openai').toLowerCase();
    const provider: ProviderId =
      rawProvider === 'elevenlabs' || rawProvider === 'inworld' || rawProvider === 'demo'
        ? rawProvider
        : 'openai';

    const position =
      this.getAttribute('position') === 'bottom-left' ? 'bottom-left' : 'bottom-right';

    const title = this.getAttribute('title') || 'Vic';
    const rawWa = this.getAttribute('whatsapp-number');
    // Default to Voll Solutions official number unless explicitly set to empty string
    const whatsappNumber = rawWa === null ? '551152823865' : rawWa.replace(/\D/g, '');

    return {
      apiBase: (this.getAttribute('api-base') || window.location.origin).replace(/\/+$/, ''),
      provider,
      title,
      subtitle: this.getAttribute('subtitle') || 'SDR da Voll',
      callButtonLabel: this.getAttribute('call-button-label') || 'Falar',
      greeting: this.getAttribute('greeting') || '',
      position,
      offsetBottom: Number(this.getAttribute('offset-bottom') || 24),
      offsetSide: Number(this.getAttribute('offset-side') || 24),
      accentColor: this.getAttribute('accent-color') || '#e6274e',
      logoUrl: this.getAttribute('logo-url') || undefined,
      whatsappNumber,
      scheduleWebhookUrl: this.getAttribute('schedule-webhook-url') || undefined,
      agentId: this.getAttribute('agent-id') || undefined,
      voice: this.getAttribute('voice') || undefined,
      model: this.getAttribute('model') || undefined,
      promptId: this.getAttribute('prompt-id') || undefined,
      promptVersion: this.getAttribute('prompt-version') || undefined,
      instructions: this.getAttribute('instructions') || undefined,
      adminPassword: this.getAttribute('admin-password') || undefined,
      showProviderBadge: this.getAttribute('show-provider-badge') !== 'false',
    };
  }

  public open(targetView?: WidgetView): void {
    this.minimized = false;
    if (targetView) {
      this.view = targetView;
    }
    this.render();
  }

  public close(): void {
    this.minimized = true;
    this.render();
  }

  public async startCall(): Promise<void> {
    this.minimized = false;
    this.view = 'voice';
    if (this.connectionState === 'connecting' || this.connectionState === 'connected') {
      this.render();
      return;
    }

    this.errorMessage = '';
    this.noticeMessage = '';
    this.isMuted = false;
    this.transcripts = [];
    this.render();

    const cfg = this.getConfig();

    // Proteções antes de pedir o token: ID do visitante, duração máxima e captcha
    {
      this.connectionState = 'connecting';
      this.render();
      try {
        const status = await fetchGuardStatus(cfg.apiBase);
        this.maxCallSeconds = status.maxCallSeconds;
        cfg.visitorId = getVisitorId();
        if (cfg.provider !== 'demo' && status.turnstileSiteKey && !cfg.adminPassword) {
          cfg.turnstileToken = await getTurnstileToken(status.turnstileSiteKey, cfg.offsetBottom);
        }
      } catch (err) {
        this.connectionState = 'error';
        this.errorMessage =
          err instanceof Error ? err.message : 'Não foi possível iniciar a chamada. Tente de novo.';
        this.render();
        return;
      }
      // Visitante desistiu durante a verificação
      if (this.view !== 'voice') {
        this.connectionState = 'idle';
        return;
      }
    }
    const callbacks = {
      onStateChange: (state: ConnectionState) => {
        this.connectionState = state;
        if (state === 'connected') {
          this.startCallTimer();
        } else if (state === 'idle' || state === 'error') {
          this.stopCallTimer();
        }
        this.render();
      },
      onModeChange: (mode: VoiceMode) => {
        this.voiceMode = mode;
        this.updateStatusPillOnly();
      },
      onTranscript: (item: TranscriptItem) => {
        const idx = this.transcripts.findIndex((e) => e.id === item.id);
        if (idx >= 0) {
          this.transcripts[idx] = item;
        } else {
          this.transcripts.push(item);
        }
        this.updateTranscriptOnly();
      },
      onAudioLevel: (level: number) => {
        this.audioLevel = level;
      },
      onError: (msg: string, code?: string) => {
        if (code === 'LIMIT_REACHED') {
          // Em vez de bloquear, leva o lead para o WhatsApp
          this.errorMessage = '';
          this.noticeMessage = msg;
          this.view = 'whatsapp';
          this.render();
          return;
        }
        this.errorMessage = msg;
        this.render();
      },
      onToolAction: (action: 'transferHuman' | 'spam', reason?: string) => {
        this.dispatchEvent(
          new CustomEvent(`voll:${action}`, {
            bubbles: true,
            composed: true,
            detail: { reason },
          })
        );
        if (action === 'transferHuman') {
          this.scheduleConfirmed = null;
          this.view = 'schedule';
          this.render();
        } else if (action === 'spam') {
          setTimeout(() => {
            void this.endCall();
          }, 4500);
        }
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
    this.transcripts = [];
    this.errorMessage = '';
    this.stopCallTimer();
    this.view = 'launcher';
    this.render();
  }

  private applyCssVars(): void {
    const cfg = this.getConfig();
    this.style.setProperty('--voll-accent', cfg.accentColor);
    this.style.setProperty('--voll-offset-bottom', `${cfg.offsetBottom}px`);
    this.style.setProperty('--voll-offset-side', `${cfg.offsetSide}px`);
  }

  private avatarHtml(small = false): string {
    const cfg = this.getConfig();
    const cls = small ? 'voll-avatar sm' : 'voll-avatar';
    const src = cfg.logoUrl || VIC_AVATAR_DATA_URL;
    return `<div class="${cls}"><img src="${this.escapeAttr(src)}" alt="${this.escapeAttr(cfg.title)} · Voll Solutions" /></div>`;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private escapeAttr(str: string): string {
    return this.escapeHtml(str).replace(/'/g, '&#39;');
  }

  private render(): void {
    const cfg = this.getConfig();

    if (this.minimized) {
      const isLive = this.connectionState === 'connected';
      this.rootEl.innerHTML = `
        <button type="button" class="voll-mini-pill ${isLive ? 'is-live' : ''}" data-action="expand">
          ${this.avatarHtml(true)}
          <span>${isLive ? `Em chamada · ${this.elapsedFormatted}` : this.escapeHtml(cfg.title)}</span>
        </button>
      `;
      this.rootEl.querySelector('[data-action="expand"]')?.addEventListener('click', () => {
        this.minimized = false;
        this.render();
      });
      return;
    }

    if (this.view === 'voice') {
      this.renderVoiceView(cfg);
      return;
    }

    if (this.view === 'whatsapp') {
      this.renderWhatsAppView(cfg);
      return;
    }

    if (this.view === 'schedule') {
      this.renderScheduleView(cfg);
      return;
    }

    this.renderLauncherView(cfg);
  }

  private renderLauncherView(cfg: WidgetConfig): void {
    this.rootEl.innerHTML = `
      <section class="voll-card voll-launcher-card" role="region" aria-label="Contato Voll Solutions">
        <div class="voll-launcher-head">
          ${this.avatarHtml()}
          <div class="voll-launcher-meta">
            <h2 class="voll-launcher-title">${this.escapeHtml(cfg.title)}</h2>
            <p class="voll-launcher-sub">${this.escapeHtml(cfg.subtitle)}</p>
          </div>
          <button type="button" class="voll-sq-btn" data-action="minimize" aria-label="Minimizar">
            ${MINIMIZE_ICON}
          </button>
        </div>

        <div class="voll-launcher-actions">
          <button type="button" class="voll-cta-voice" data-action="go-voice">
            ${PHONE_ICON}
            <span>${this.escapeHtml(cfg.callButtonLabel)}</span>
          </button>
          <button type="button" class="voll-cta-whatsapp" data-action="go-whatsapp">
            ${WHATSAPP_ICON}
            <span>WhatsApp</span>
          </button>
        </div>

        <div class="voll-launcher-footer">
          <span>Atendimento inteligente Voll</span>
          <button type="button" class="voll-link-btn" data-action="go-schedule">
            Agendar reunião
          </button>
        </div>
      </section>
    `;

    this.rootEl.querySelector('[data-action="minimize"]')?.addEventListener('click', () => {
      this.close();
    });
    this.rootEl.querySelector('[data-action="go-voice"]')?.addEventListener('click', () => {
      void this.startCall();
    });
    this.rootEl.querySelector('[data-action="go-whatsapp"]')?.addEventListener('click', () => {
      this.view = 'whatsapp';
      this.render();
    });
    this.rootEl.querySelector('[data-action="go-schedule"]')?.addEventListener('click', () => {
      this.scheduleConfirmed = null;
      this.view = 'schedule';
      this.render();
    });
  }

  private getVoiceStatusMeta(): { label: string; cls: string } {
    if (this.connectionState === 'connecting') {
      return { label: 'Conectando...', cls: 'connecting' };
    }
    if (this.connectionState === 'connected') {
      if (this.isMuted) return { label: 'Silenciado', cls: '' };
      if (this.voiceMode === 'speaking') return { label: 'Falando', cls: 'speaking' };
      if (this.voiceMode === 'thinking') return { label: 'Pensando...', cls: 'connecting' };
      return { label: 'Ouvindo', cls: 'live' };
    }
    return { label: 'Pronto', cls: '' };
  }

  private renderVoiceView(cfg: WidgetConfig): void {
    const isConnected = this.connectionState === 'connected';
    const isConnecting = this.connectionState === 'connecting';
    const status = this.getVoiceStatusMeta();

    this.rootEl.innerHTML = `
      <section class="voll-card" role="dialog" aria-label="Chamada de voz Voll Solutions">
        <header class="voll-panel-head">
          ${this.avatarHtml(true)}
          <div class="voll-panel-title-wrap">
            <h2 class="voll-panel-title">Em chamada com ${this.escapeHtml(cfg.title)}</h2>
          </div>
          <div class="voll-voice-status-right">
            <div class="voll-bars" aria-hidden="true">
              <span class="voll-bar"></span>
              <span class="voll-bar"></span>
              <span class="voll-bar"></span>
              <span class="voll-bar"></span>
              <span class="voll-bar"></span>
            </div>
            <span class="voll-timer" data-ref="timer">${this.elapsedFormatted}</span>
            <button type="button" class="voll-sq-btn" data-action="minimize" aria-label="Minimizar">
              ${MINIMIZE_ICON}
            </button>
          </div>
        </header>

        <div class="voll-voice-body">
          ${
            this.errorMessage
              ? `<div class="voll-error-box">${this.escapeHtml(this.errorMessage)}</div>`
              : ''
          }
          <div class="voll-section-heading">
            <span>Transcrição ao vivo</span>
            <span class="voll-status-pill ${status.cls}" data-ref="status-pill">${status.label}</span>
          </div>
          <div class="voll-transcript" data-ref="transcript" aria-live="polite"></div>

          ${
            isConnected
              ? `<form class="voll-text-form" data-ref="text-form">
                  <input type="text" class="voll-text-input" placeholder="Ou digite uma mensagem..." autocomplete="off" />
                  <button type="submit" class="voll-send-btn">Enviar</button>
                </form>`
              : ''
          }
        </div>

        <footer class="voll-voice-controls">
          <div class="voll-circle-group">
            ${
              isConnected || isConnecting
                ? `<button type="button" class="voll-circle-btn ${this.isMuted ? 'muted' : ''}" data-action="toggle-mute" aria-label="${this.isMuted ? 'Ativar microfone' : 'Silenciar microfone'}">
                    ${this.isMuted ? MIC_OFF_ICON : MIC_ICON}
                  </button>
                  <button type="button" class="voll-circle-btn hangup" data-action="hangup" aria-label="Encerrar chamada">
                    ${PHONE_HANGUP_ICON}
                  </button>`
                : `<button type="button" class="voll-circle-btn call-start" data-action="retry-call" aria-label="Iniciar chamada">
                    ${PHONE_ICON}
                  </button>`
            }
            <span class="voll-vdivider" aria-hidden="true"></span>
          </div>

          <div class="voll-voice-links">
            <button type="button" class="voll-link-btn" data-action="go-schedule">
              Agendar reunião
            </button>
            <button type="button" class="voll-link-btn muted" data-action="go-whatsapp">
              Falar no WhatsApp
            </button>
          </div>
        </footer>
      </section>
    `;

    this.updateTranscriptOnly();

    this.rootEl.querySelector('[data-action="minimize"]')?.addEventListener('click', () => {
      this.close();
    });
    this.rootEl.querySelector('[data-action="toggle-mute"]')?.addEventListener('click', () => {
      this.isMuted = !this.isMuted;
      this.client?.setMuted(this.isMuted);
      this.render();
    });
    this.rootEl.querySelector('[data-action="hangup"]')?.addEventListener('click', () => {
      void this.endCall();
    });
    this.rootEl.querySelector('[data-action="retry-call"]')?.addEventListener('click', () => {
      void this.startCall();
    });
    this.rootEl.querySelector('[data-action="go-schedule"]')?.addEventListener('click', () => {
      this.scheduleConfirmed = null;
      this.view = 'schedule';
      this.render();
    });
    this.rootEl.querySelector('[data-action="go-whatsapp"]')?.addEventListener('click', () => {
      this.view = 'whatsapp';
      this.render();
    });

    const textForm = this.rootEl.querySelector('[data-ref="text-form"]') as HTMLFormElement | null;
    textForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = textForm.querySelector('input') as HTMLInputElement;
      const value = input.value.trim();
      if (!value || !this.client) return;
      input.value = '';
      void this.client.sendTextMessage(value);
    });
  }

  private formatPhoneDisplay(digits: string): string {
    if (!digits) return '';
    if (digits.length === 13 && digits.startsWith('55')) {
      return `+${digits.slice(0, 2)} (${digits.slice(2, 4)}) ${digits.slice(4, 9)}-${digits.slice(9)}`;
    }
    if (digits.length === 12 && digits.startsWith('55')) {
      return `+${digits.slice(0, 2)} (${digits.slice(2, 4)}) ${digits.slice(4, 8)}-${digits.slice(8)}`;
    }
    return `+${digits}`;
  }

  private renderWhatsAppView(cfg: WidgetConfig): void {
    const hasNumber = Boolean(cfg.whatsappNumber);
    const formattedDisplay = this.formatPhoneDisplay(cfg.whatsappNumber);

    this.rootEl.innerHTML = `
      <section class="voll-card" role="dialog" aria-label="Contato pelo WhatsApp">
        <header class="voll-panel-head clean">
          <button type="button" class="voll-sq-btn" data-action="back" aria-label="Voltar">
            ${BACK_ICON}
          </button>
          ${this.avatarHtml(true)}
          <div class="voll-panel-title-wrap">
            <h2 class="voll-panel-title">Contato pelo WhatsApp</h2>
            <p class="voll-panel-sub">${this.escapeHtml(cfg.title)} ${this.escapeHtml(cfg.subtitle)}</p>
            ${
              formattedDisplay
                ? `<div class="voll-wa-number-row">
                    <span>${this.escapeHtml(formattedDisplay)}</span>
                    <button type="button" class="voll-copy-btn" data-action="copy-wa" aria-label="Copiar número de WhatsApp">
                      ${COPY_ICON}<span>Copiar</span>
                    </button>
                  </div>`
                : ''
            }
          </div>
          <button type="button" class="voll-sq-btn" data-action="close" aria-label="Fechar">
            ${CLOSE_ICON}
          </button>
        </header>

        <form class="voll-form-body" data-ref="wa-form">
          ${
            this.noticeMessage
              ? `<div class="voll-notice-box" role="status">${this.escapeHtml(this.noticeMessage)}</div>`
              : ''
          }
          ${
            !hasNumber
              ? `<div class="voll-error-box">
                  Número de WhatsApp ainda não configurado neste canal. Você pode agendar uma reunião ou falar por voz.
                </div>`
              : ''
          }
          <div class="voll-field">
            <label for="wa-name">Nome</label>
            <input id="wa-name" name="name" type="text" required placeholder="Seu nome completo" value="${this.escapeAttr(this.lead.name)}" />
          </div>
          <div class="voll-field">
            <label for="wa-email">E-mail</label>
            <input id="wa-email" name="email" type="email" required placeholder="voce@empresa.com.br" value="${this.escapeAttr(this.lead.email)}" />
          </div>
          <div class="voll-field">
            <label for="wa-phone">WhatsApp (com DDD)</label>
            <input id="wa-phone" name="phone" type="tel" required placeholder="(11) 99999-9999" value="${this.escapeAttr(this.lead.phone)}" />
          </div>
          <div class="voll-field">
            <label for="wa-company">Empresa</label>
            <input id="wa-company" name="company" type="text" required placeholder="Nome da empresa" value="${this.escapeAttr(this.lead.company)}" />
          </div>

          <button type="submit" class="voll-submit-whatsapp" ${!hasNumber ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}>
            ${WHATSAPP_WHITE_ICON}
            <span>Conversar no WhatsApp</span>
          </button>
        </form>
      </section>
    `;

    this.rootEl.querySelector('[data-action="back"]')?.addEventListener('click', () => {
      this.view = this.connectionState === 'connected' ? 'voice' : 'launcher';
      this.render();
    });
    this.rootEl.querySelector('[data-action="close"]')?.addEventListener('click', () => {
      this.close();
    });

    const copyBtn = this.rootEl.querySelector('[data-action="copy-wa"]') as HTMLButtonElement | null;
    copyBtn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(formattedDisplay);
      } catch {
        // Fallback for browsers without clipboard API
        const tmp = document.createElement('textarea');
        tmp.value = formattedDisplay;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      copyBtn.classList.add('copied');
      copyBtn.innerHTML = `${CHECK_ICON}<span>Copiado</span>`;
      setTimeout(() => {
        copyBtn.classList.remove('copied');
        copyBtn.innerHTML = `${COPY_ICON}<span>Copiar</span>`;
      }, 1800);
    });

    const form = this.rootEl.querySelector('[data-ref="wa-form"]') as HTMLFormElement | null;
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!cfg.whatsappNumber) return;
      const fd = new FormData(form);
      this.lead = {
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        company: String(fd.get('company') || '').trim(),
      };

      const msg = [
        `Olá! Vim pelo site da Voll Solutions e gostaria de conversar.`,
        `Nome: ${this.lead.name}`,
        `E-mail: ${this.lead.email}`,
        `WhatsApp: ${this.lead.phone}`,
        `Empresa: ${this.lead.company}`,
      ].join('\n');

      const waUrl = `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    });
  }

  private renderScheduleView(cfg: WidgetConfig): void {
    const visibleDays = this.days.slice(this.dayPage * 3, this.dayPage * 3 + 3);
    const maxDayPage = Math.max(0, Math.ceil(this.days.length / 3) - 1);

    const visibleTimes = TIME_SLOTS.slice(this.timePage * 3, this.timePage * 3 + 3);
    const maxTimePage = Math.max(0, Math.ceil(TIME_SLOTS.length / 3) - 1);

    this.rootEl.innerHTML = `
      <section class="voll-card" role="dialog" aria-label="Agendar reunião">
        <header class="voll-panel-head clean">
          <button type="button" class="voll-sq-btn" data-action="back" aria-label="Voltar">
            ${BACK_ICON}
          </button>
          ${this.avatarHtml(true)}
          <div class="voll-panel-title-wrap">
            <h2 class="voll-panel-title">Agendar reunião</h2>
            <p class="voll-panel-sub">${this.escapeHtml(cfg.title)} · ${this.escapeHtml(cfg.subtitle)}</p>
          </div>
          <button type="button" class="voll-sq-btn" data-action="close" aria-label="Fechar">
            ${CLOSE_ICON}
          </button>
        </header>

        ${
          this.scheduleConfirmed
            ? `<div class="voll-form-body">
                <div class="voll-success-box">
                  <strong>Reunião solicitada com sucesso!</strong>
                  ${this.escapeHtml(this.lead.name)}, reservamos sua solicitação para
                  <b>${this.scheduleConfirmed.day.dayName} ${this.scheduleConfirmed.day.dateLabel} às ${this.scheduleConfirmed.time}</b>.
                  Nosso time da Voll Solutions enviará a confirmação para ${this.escapeHtml(this.lead.email)}.
                </div>
                ${
                  cfg.whatsappNumber
                    ? `<button type="button" class="voll-submit-whatsapp" data-action="confirm-wa">
                        ${WHATSAPP_WHITE_ICON}
                        <span>Enviar confirmação no WhatsApp</span>
                      </button>`
                    : ''
                }
                <button type="button" class="voll-submit-accent" data-action="back-done">
                  Voltar ao atendimento
                </button>
              </div>`
            : `<form class="voll-form-body" data-ref="schedule-form">
                <div class="voll-field">
                  <label for="sc-name">Nome</label>
                  <input id="sc-name" name="name" type="text" required placeholder="Seu nome completo" value="${this.escapeAttr(this.lead.name)}" />
                </div>
                <div class="voll-field">
                  <label for="sc-email">E-mail</label>
                  <input id="sc-email" name="email" type="email" required placeholder="voce@empresa.com.br" value="${this.escapeAttr(this.lead.email)}" />
                </div>
                <div class="voll-field">
                  <label for="sc-company">Empresa</label>
                  <input id="sc-company" name="company" type="text" required placeholder="Nome da empresa" value="${this.escapeAttr(this.lead.company)}" />
                </div>

                <div>
                  <div class="voll-picker-label">1. Escolha o dia</div>
                  <div class="voll-carousel-row">
                    <button type="button" class="voll-arrow-btn" data-action="day-prev" ${this.dayPage === 0 ? 'disabled' : ''} aria-label="Dias anteriores">&lsaquo;</button>
                    <div class="voll-slot-grid">
                      ${visibleDays
                        .map(
                          (d) => `<button type="button" class="voll-slot-btn ${d.iso === this.selectedDayIso ? 'selected' : ''}" data-day="${d.iso}">
                            <span class="day-name">${d.dayName}</span>
                            <span>${d.dateLabel}</span>
                          </button>`
                        )
                        .join('')}
                    </div>
                    <button type="button" class="voll-arrow-btn" data-action="day-next" ${this.dayPage >= maxDayPage ? 'disabled' : ''} aria-label="Próximos dias">&rsaquo;</button>
                  </div>
                </div>

                <div>
                  <div class="voll-picker-label">2. Escolha o horário</div>
                  <div class="voll-carousel-row">
                    <button type="button" class="voll-arrow-btn" data-action="time-prev" ${this.timePage === 0 ? 'disabled' : ''} aria-label="Horários anteriores">&lsaquo;</button>
                    <div class="voll-slot-grid">
                      ${visibleTimes
                        .map(
                          (t) => `<button type="button" class="voll-slot-btn ${t === this.selectedTime ? 'selected' : ''}" data-time="${t}">
                            ${t}
                          </button>`
                        )
                        .join('')}
                    </div>
                    <button type="button" class="voll-arrow-btn" data-action="time-next" ${this.timePage >= maxTimePage ? 'disabled' : ''} aria-label="Próximos horários">&rsaquo;</button>
                  </div>
                </div>

                <button type="submit" class="voll-submit-accent">
                  Confirmar reunião
                </button>
              </form>`
        }
      </section>
    `;

    this.rootEl.querySelector('[data-action="back"]')?.addEventListener('click', () => {
      this.view = this.connectionState === 'connected' ? 'voice' : 'launcher';
      this.render();
    });
    this.rootEl.querySelector('[data-action="close"]')?.addEventListener('click', () => {
      this.close();
    });
    this.rootEl.querySelector('[data-action="back-done"]')?.addEventListener('click', () => {
      this.scheduleConfirmed = null;
      this.view = this.connectionState === 'connected' ? 'voice' : 'launcher';
      this.render();
    });
    this.rootEl.querySelector('[data-action="confirm-wa"]')?.addEventListener('click', () => {
      if (!cfg.whatsappNumber || !this.scheduleConfirmed) return;
      const msg = [
        `Olá! Acabei de solicitar o agendamento de uma reunião pelo site da Voll Solutions:`,
        `Data: ${this.scheduleConfirmed.day.dayName} ${this.scheduleConfirmed.day.dateLabel} às ${this.scheduleConfirmed.time}`,
        `Nome: ${this.lead.name}`,
        `E-mail: ${this.lead.email}`,
        `Empresa: ${this.lead.company}`,
      ].join('\n');
      window.open(
        `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(msg)}`,
        '_blank',
        'noopener,noreferrer'
      );
    });

    const syncLeadDraft = () => {
      const form = this.rootEl.querySelector('[data-ref="schedule-form"]') as HTMLFormElement | null;
      if (!form) return;
      const fd = new FormData(form);
      this.lead.name = String(fd.get('name') || '');
      this.lead.email = String(fd.get('email') || '');
      this.lead.company = String(fd.get('company') || '');
    };

    this.rootEl.querySelector('[data-action="day-prev"]')?.addEventListener('click', () => {
      syncLeadDraft();
      this.dayPage = Math.max(0, this.dayPage - 1);
      this.render();
    });
    this.rootEl.querySelector('[data-action="day-next"]')?.addEventListener('click', () => {
      syncLeadDraft();
      this.dayPage = Math.min(maxDayPage, this.dayPage + 1);
      this.render();
    });
    this.rootEl.querySelectorAll('[data-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncLeadDraft();
        this.selectedDayIso = (btn as HTMLElement).dataset.day || this.selectedDayIso;
        this.render();
      });
    });

    this.rootEl.querySelector('[data-action="time-prev"]')?.addEventListener('click', () => {
      syncLeadDraft();
      this.timePage = Math.max(0, this.timePage - 1);
      this.render();
    });
    this.rootEl.querySelector('[data-action="time-next"]')?.addEventListener('click', () => {
      syncLeadDraft();
      this.timePage = Math.min(maxTimePage, this.timePage + 1);
      this.render();
    });
    this.rootEl.querySelectorAll('[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncLeadDraft();
        this.selectedTime = (btn as HTMLElement).dataset.time || this.selectedTime;
        this.render();
      });
    });

    const scheduleForm = this.rootEl.querySelector(
      '[data-ref="schedule-form"]'
    ) as HTMLFormElement | null;
    scheduleForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      syncLeadDraft();
      const chosenDay =
        this.days.find((d) => d.iso === this.selectedDayIso) || this.days[0];

      if (cfg.scheduleWebhookUrl) {
        fetch(cfg.scheduleWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...this.lead,
            date: chosenDay.iso,
            time: this.selectedTime,
            source: 'voll-voice-widget',
          }),
        }).catch(() => {});
      }

      this.dispatchEvent(
        new CustomEvent('voll:schedule', {
          bubbles: true,
          composed: true,
          detail: { ...this.lead, date: chosenDay.iso, time: this.selectedTime },
        })
      );

      this.scheduleConfirmed = { day: chosenDay, time: this.selectedTime };
      this.render();
    });
  }

  private updateStatusPillOnly(): void {
    const pill = this.rootEl.querySelector('[data-ref="status-pill"]');
    if (!pill) return;
    const status = this.getVoiceStatusMeta();
    pill.textContent = status.label;
    pill.className = `voll-status-pill ${status.cls}`;
  }

  private updateTranscriptOnly(): void {
    const container = this.rootEl.querySelector('[data-ref="transcript"]') as HTMLDivElement | null;
    if (!container) return;

    if (this.transcripts.length === 0) {
      container.innerHTML = `
        <div class="voll-transcript-empty">
          Fale naturalmente — a transcrição aparece aqui em tempo real.
        </div>
      `;
      return;
    }

    container.innerHTML = '';
    for (const entry of this.transcripts) {
      const bubble = document.createElement('div');
      bubble.className = `voll-msg ${entry.role}`;

      const roleEl = document.createElement('span');
      roleEl.className = 'voll-msg-role';
      roleEl.textContent = entry.role === 'user' ? 'Você' : 'Vic · Voll';

      const textEl = document.createElement('span');
      textEl.textContent = entry.text;

      bubble.append(roleEl, textEl);
      container.append(bubble);
    }
    container.scrollTop = container.scrollHeight;
  }

  private startCallTimer(): void {
    this.stopCallTimer();
    this.callStartedAt = Date.now();
    this.elapsedFormatted = '00:00';
    this.timerInterval = setInterval(() => {
      if (!this.callStartedAt) return;
      const elapsedSec = Math.floor((Date.now() - this.callStartedAt) / 1000);
      const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
      const secs = String(elapsedSec % 60).padStart(2, '0');
      this.elapsedFormatted = `${mins}:${secs}`;

      if (this.maxCallSeconds > 0) {
        const remaining = this.maxCallSeconds - elapsedSec;
        if (remaining <= 0) {
          void this.endCallForTimeLimit();
          return;
        }
        if (remaining <= 10) {
          this.elapsedFormatted = `Encerrando em ${remaining}s`;
        }
      }

      const timerNode = this.rootEl.querySelector('[data-ref="timer"]');
      if (timerNode) timerNode.textContent = this.elapsedFormatted;
    }, 500);
  }

  private async endCallForTimeLimit(): Promise<void> {
    if (this.endingForTimeLimit) return;
    this.endingForTimeLimit = true;
    try {
      await this.endCall();
      this.noticeMessage =
        'O tempo da chamada de voz acabou. Continue a conversa pelo WhatsApp ou agende uma reunião com nosso time.';
      this.minimized = false;
      this.view = 'whatsapp';
      this.render();
    } finally {
      this.endingForTimeLimit = false;
    }
  }

  private stopCallTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.callStartedAt = null;
    this.elapsedFormatted = '00:00';
  }

  private startBarLoop(): void {
    if (this.waveRafId !== null) return;
    const weights = [0.55, 0.9, 1.0, 0.8, 0.5];
    const tick = () => {
      const bars = this.rootEl.querySelectorAll('.voll-bar');
      if (bars.length === 5) {
        const active = this.connectionState === 'connected' && !this.isMuted;
        this.wavePhase += active ? 0.16 : 0.04;
        const amp = active ? Math.max(0.28, this.audioLevel) : 0.14;
        bars.forEach((bar, i) => {
          const wave = Math.sin(this.wavePhase + i * 0.9) * 0.5 + 0.5;
          const h = Math.round(5 + wave * 16 * amp * weights[i]);
          (bar as HTMLElement).style.height = `${h}px`;
        });
      }
      this.waveRafId = requestAnimationFrame(tick);
    };
    this.waveRafId = requestAnimationFrame(tick);
  }

  private stopBarLoop(): void {
    if (this.waveRafId !== null) {
      cancelAnimationFrame(this.waveRafId);
      this.waveRafId = null;
    }
  }
}
