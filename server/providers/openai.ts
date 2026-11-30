import { config } from '../config.js';

export interface OpenAITokenResponse {
  provider: 'openai';
  clientSecret: string;
  expiresAt: number | null;
  callsUrl: string;
  model: string;
  voice: string;
}

interface OpenAIClientSecretApiResponse {
  value?: string;
  expires_at?: number;
  client_secret?: {
    value?: string;
    expires_at?: number;
  };
}

export async function createOpenAIRealtimeToken(overrides?: {
  model?: string;
  voice?: string;
  instructions?: string;
}): Promise<OpenAITokenResponse> {
  if (!config.openai.apiKey) {
    throw new Error('OPENAI_API_KEY não configurada no servidor.');
  }

  const model = overrides?.model || config.openai.model;
  const voice = overrides?.voice || config.openai.voice;
  const instructions = overrides?.instructions || config.systemPrompt;

  const response = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.openai.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      session: {
        type: 'realtime',
        model,
        instructions,
        audio: {
          output: {
            voice,
          },
        },
      },
    }),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(`OpenAI /v1/realtime/client_secrets falhou (${response.status}): ${details}`);
  }

  const data = (await response.json()) as OpenAIClientSecretApiResponse;
  const clientSecret = data.value ?? data.client_secret?.value;
  const expiresAt = data.expires_at ?? data.client_secret?.expires_at ?? null;

  if (!clientSecret) {
    throw new Error('Resposta da OpenAI não retornou client secret efêmero.');
  }

  return {
    provider: 'openai',
    clientSecret,
    expiresAt,
    callsUrl: 'https://api.openai.com/v1/realtime/calls',
    model,
    voice,
  };
}
