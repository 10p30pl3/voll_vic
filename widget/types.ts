export type ProviderId = 'openai' | 'elevenlabs' | 'inworld' | 'demo';

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'error';

export type VoiceMode = 'idle' | 'listening' | 'speaking' | 'thinking';

export interface TranscriptItem {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  final: boolean;
  timestamp: number;
}

export interface WidgetConfig {
  apiBase: string;
  provider: ProviderId;
  title: string;
  subtitle: string;
  greeting: string;
  position: 'bottom-right' | 'bottom-left';
  offsetBottom: number;
  offsetSide: number;
  accentColor: string;
  agentId?: string;
  voice?: string;
  model?: string;
  showProviderBadge: boolean;
}

export interface STSSessionCallbacks {
  onStateChange: (state: ConnectionState) => void;
  onModeChange: (mode: VoiceMode) => void;
  onTranscript: (item: TranscriptItem) => void;
  onAudioLevel: (level: number, source: 'input' | 'output') => void;
  onError: (message: string) => void;
}

export interface STSProviderClient {
  readonly provider: ProviderId;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  setMuted(muted: boolean): void;
  sendTextMessage(text: string): Promise<void>;
}
