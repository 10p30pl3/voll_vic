export type ProviderId = 'openai' | 'elevenlabs' | 'inworld' | 'demo';

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'error';

export type VoiceMode = 'idle' | 'listening' | 'speaking' | 'thinking';

export type WidgetView = 'launcher' | 'voice' | 'whatsapp' | 'schedule';

export interface TranscriptItem {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  final: boolean;
  timestamp: number;
}

export interface LeadData {
  name: string;
  email: string;
  company: string;
  phone: string;
}

export interface WidgetConfig {
  apiBase: string;
  provider: ProviderId;
  title: string;
  subtitle: string;
  callButtonLabel: string;
  greeting: string;
  position: 'bottom-right' | 'bottom-left';
  offsetBottom: number;
  offsetSide: number;
  accentColor: string;
  logoUrl?: string;
  whatsappNumber: string;
  scheduleWebhookUrl?: string;
  agentId?: string;
  voice?: string;
  model?: string;
  promptId?: string;
  promptVersion?: string;
  instructions?: string;
  /** Só para a página de teste interna: habilita overrides no backend. */
  adminPassword?: string;
  /** Preenchidos pelo widget a cada chamada (não são atributos). */
  visitorId?: string;
  turnstileToken?: string;
  showProviderBadge: boolean;
}

export interface STSSessionCallbacks {
  onStateChange: (state: ConnectionState) => void;
  onModeChange: (mode: VoiceMode) => void;
  onTranscript: (item: TranscriptItem) => void;
  onAudioLevel: (level: number, source: 'input' | 'output') => void;
  onError: (message: string, code?: string) => void;
  onToolAction?: (action: 'transferHuman' | 'spam', reason?: string) => void;
}

export interface STSProviderClient {
  readonly provider: ProviderId;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  setMuted(muted: boolean): void;
  sendTextMessage(text: string): Promise<void>;
}
