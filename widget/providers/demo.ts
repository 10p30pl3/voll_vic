import type { STSProviderClient, STSSessionCallbacks, WidgetConfig } from '../types.js';
import { uid } from './base.js';

export class DemoRealtimeClient implements STSProviderClient {
  readonly provider = 'demo' as const;

  private config: WidgetConfig;
  private callbacks: STSSessionCallbacks;
  private timer: ReturnType<typeof setInterval> | null = null;
  private muted = false;
  private active = false;

  constructor(config: WidgetConfig, callbacks: STSSessionCallbacks) {
    this.config = config;
    this.callbacks = callbacks;
  }

  async connect(): Promise<void> {
    this.callbacks.onStateChange('connecting');
    await new Promise((r) => setTimeout(r, 650));

    this.active = true;
    this.callbacks.onStateChange('connected');
    this.callbacks.onModeChange('speaking');

    const greeting =
      this.config.greeting ||
      'Olá! Eu sou a Viny, assistente de voz da Voll Solutions. Este é o modo demonstração — digite ou configure uma API key no .env para falar por voz real via WebRTC!';

    this.streamReply(greeting);

    let phase = 0;
    this.timer = setInterval(() => {
      if (!this.active) return;
      phase += 0.35;
      const level = this.muted ? 0.02 : Math.abs(Math.sin(phase)) * 0.45 + 0.08;
      this.callbacks.onAudioLevel(level, 'input');
    }, 90);
  }

  private streamReply(fullText: string): void {
    const id = uid('ast');
    const words = fullText.split(' ');
    let index = 0;
    this.callbacks.onModeChange('speaking');

    const step = () => {
      if (!this.active) return;
      index += 1;
      const slice = words.slice(0, index).join(' ');
      const done = index >= words.length;
      this.callbacks.onAudioLevel(done ? 0.05 : 0.45 + Math.random() * 0.4, 'output');
      this.callbacks.onTranscript({
        id,
        role: 'assistant',
        text: slice,
        final: done,
        timestamp: Date.now(),
      });
      if (!done) {
        setTimeout(step, 55);
      } else {
        this.callbacks.onModeChange('listening');
      }
    };
    setTimeout(step, 120);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  async sendTextMessage(text: string): Promise<void> {
    if (!this.active) return;
    this.callbacks.onTranscript({
      id: uid('usr'),
      role: 'user',
      text,
      final: true,
      timestamp: Date.now(),
    });
    this.callbacks.onModeChange('thinking');
    await new Promise((r) => setTimeout(r, 500));

    const lower = text.toLowerCase();
    let reply =
      'Na Voll Solutions unimos Voll 360°, Voll Flows e WhatsApp Business Calling API em um só fluxo. Quer agendar uma demonstração com um especialista?';
    if (lower.includes('preço') || lower.includes('plano') || lower.includes('valor')) {
      reply =
        'Nossos planos são desenhados sob medida para o volume de atendimento da sua operação. Você pode falar direto com nosso time comercial em comercial@vollsolutions.com.br ou (11) 5282-3865.';
    } else if (lower.includes('whatsapp') || lower.includes('voz') || lower.includes('chamada')) {
      reply =
        'Com a WhatsApp Business Calling API e o Canal de Voz SIP da Voll, seus clientes ligam e são atendidos pela IA de voz ou transferidos para um humano sem perder o histórico!';
    }

    this.streamReply(reply);
  }

  async disconnect(): Promise<void> {
    this.active = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.callbacks.onAudioLevel(0, 'input');
    this.callbacks.onModeChange('idle');
    this.callbacks.onStateChange('idle');
  }
}
