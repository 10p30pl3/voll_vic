import 'dotenv/config';
import { VIC_REALTIME_TOOLS, VIC_SYSTEM_PROMPT } from '../api/_lib/prompt.mjs';

export type STSProviderId = 'openai' | 'elevenlabs' | 'inworld';
export { VIC_REALTIME_TOOLS };

function parseOrigins(raw: string | undefined): string[] {
  if (!raw || !raw.trim()) {
    return [
      'https://vollsolutions.com.br',
      'https://www.vollsolutions.com.br',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ];
  }
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function parseProvider(raw: string | undefined): STSProviderId {
  if (raw === 'elevenlabs' || raw === 'inworld' || raw === 'openai') {
    return raw;
  }
  return 'openai';
}

export const config = {
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || '0.0.0.0',
  allowedOrigins: parseOrigins(process.env.ALLOWED_ORIGINS),
  defaultProvider: parseProvider(process.env.DEFAULT_PROVIDER),
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000),
    maxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS || 20),
  },
  systemPrompt: process.env.VOLL_SYSTEM_PROMPT || VIC_SYSTEM_PROMPT,
  openai: {
    apiKey: process.env.OPENAI_API_KEY?.trim() || '',
    model: process.env.OPENAI_REALTIME_MODEL?.trim() || 'gpt-realtime-2.1',
    voice: process.env.OPENAI_REALTIME_VOICE?.trim() || 'marin',
    promptId: process.env.OPENAI_PROMPT_ID?.trim() || '',
    promptVersion: process.env.OPENAI_PROMPT_VERSION?.trim() || '',
  },
  elevenlabs: {
    apiKey: process.env.ELEVENLABS_API_KEY?.trim() || '',
    agentId: process.env.ELEVENLABS_AGENT_ID?.trim() || '',
  },
  inworld: {
    apiKey: process.env.INWORLD_API_KEY?.trim() || '',
    llmModel: process.env.INWORLD_LLM_MODEL?.trim() || 'openai/gpt-4o-mini',
    ttsModel: process.env.INWORLD_TTS_MODEL?.trim() || 'inworld-tts-2',
    voice: process.env.INWORLD_VOICE?.trim() || 'Clive',
    prompt: process.env.INWORLD_PROMPT?.trim() || '',
    apiHost: process.env.INWORLD_API_HOST?.trim() || 'api.inworld.ai',
  },
} as const;

export function getProviderAvailability() {
  return {
    openai: Boolean(config.openai.apiKey),
    elevenlabs: Boolean(config.elevenlabs.apiKey && config.elevenlabs.agentId),
    inworld: Boolean(config.inworld.apiKey),
  };
}
