import { VIC_REALTIME_TOOLS, config } from '../config.js';

export interface OpenAITokenResponse {
  provider: 'openai';
  clientSecret: string;
  expiresAt: number | null;
  callsUrl: string;
  model: string;
  voice: string;
  promptId: string | null;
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
  promptId?: string;
  promptVersion?: string;
}): Promise<OpenAITokenResponse> {
  if (!config.openai.apiKey) {
    throw new Error('OPENAI_API_KEY não configurada no servidor.');
  }

  const model = overrides?.model || config.openai.model;
  const voice = overrides?.voice || config.openai.voice;
  const rawPromptId = (overrides?.promptId || config.openai.promptId || '').trim();
  const promptId = rawPromptId.startsWith('pmpt_') ? rawPromptId : '';
  const promptVersion = (overrides?.promptVersion || config.openai.promptVersion || '').trim();

  const session: Record<string, unknown> = {
    type: 'realtime',
    model,
    audio: {
      output: {
        voice,
      },
    },
    tools: VIC_REALTIME_TOOLS,
    tool_choice: 'auto',
  };

  if (promptId) {
    session.prompt = promptVersion ? { id: promptId, version: promptVersion } : { id: promptId };
    if (overrides?.instructions) {
      session.instructions = overrides.instructions;
    }
  } else {
    session.instructions = overrides?.instructions || config.systemPrompt;
  }

  const response = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.openai.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ session }),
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
    promptId: promptId || null,
  };
}
