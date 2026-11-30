import { config } from '../config.js';

export interface ElevenLabsTokenResponse {
  provider: 'elevenlabs';
  conversationToken: string;
  agentId: string;
}

interface ElevenLabsApiResponse {
  token?: string;
}

export async function createElevenLabsWebRTCToken(overrides?: {
  agentId?: string;
}): Promise<ElevenLabsTokenResponse> {
  if (!config.elevenlabs.apiKey) {
    throw new Error('ELEVENLABS_API_KEY não configurada no servidor.');
  }

  const agentId = overrides?.agentId || config.elevenlabs.agentId;
  if (!agentId) {
    throw new Error('ELEVENLABS_AGENT_ID não configurado no servidor.');
  }

  const url = new URL('https://api.elevenlabs.io/v1/convai/conversation/token');
  url.searchParams.set('agent_id', agentId);

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'xi-api-key': config.elevenlabs.apiKey,
    },
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(
      `ElevenLabs /v1/convai/conversation/token falhou (${response.status}): ${details}`
    );
  }

  const data = (await response.json()) as ElevenLabsApiResponse;
  if (!data.token) {
    throw new Error('Resposta da ElevenLabs não retornou conversation token WebRTC.');
  }

  return {
    provider: 'elevenlabs',
    conversationToken: data.token,
    agentId,
  };
}
