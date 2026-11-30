import { createHmac, randomBytes } from 'node:crypto';
import { config } from '../config.js';

export interface InworldIceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface InworldTokenResponse {
  provider: 'inworld';
  token: string;
  expirationTime: string | null;
  iceServers: InworldIceServer[];
  callsUrl: string;
  llmModel: string;
  ttsModel: string;
  voice: string;
  instructions: string;
}

function formatUtcDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds())
  );
}

function decodeInworldBase64Key(base64Key: string): { apiKey: string; apiSecret: string } {
  const decoded = Buffer.from(base64Key, 'base64').toString('utf8');
  const separatorIndex = decoded.indexOf(':');
  if (separatorIndex <= 0 || separatorIndex === decoded.length - 1) {
    throw new Error(
      'INWORLD_API_KEY inválida. Informe a credencial Base64 gerada no Inworld Portal (formato base64 de key:secret).'
    );
  }
  return {
    apiKey: decoded.slice(0, separatorIndex),
    apiSecret: decoded.slice(separatorIndex + 1),
  };
}

function computeIw1Signature(apiSecret: string, params: string[]): string {
  let signature = `IW1${apiSecret}`;
  for (const param of params) {
    signature = createHmac('sha256', signature).update(param).digest('hex');
  }
  return createHmac('sha256', signature).update('iw1_request').digest('hex');
}

async function mintInworldSessionToken(host: string, base64ApiKey: string) {
  const { apiKey, apiSecret } = decodeInworldBase64Key(base64ApiKey);
  const dateTime = formatUtcDateTime(new Date());
  const nonce = randomBytes(16).toString('hex');
  const method = 'ai.inworld.engine.WorldEngine/GenerateToken';
  const signature = computeIw1Signature(apiSecret, [dateTime, host, method, nonce]);

  const authHeader = `IW1-HMAC-SHA256 ApiKey=${apiKey},DateTime=${dateTime},Nonce=${nonce},Signature=${signature}`;

  const response = await fetch(`https://${host}/auth/v1/tokens/token:generate`, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      Host: host,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key: apiKey,
      resources: [],
    }),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(`Inworld token:generate falhou (${response.status}): ${details}`);
  }

  const data = (await response.json()) as {
    token?: string;
    expirationTime?: string;
  };

  if (!data.token) {
    throw new Error('Resposta da Inworld não retornou session token.');
  }

  return {
    token: data.token,
    expirationTime: data.expirationTime ?? null,
  };
}

async function fetchInworldIceServers(host: string, base64ApiKey: string): Promise<InworldIceServer[]> {
  try {
    const response = await fetch(`https://${host}/v1/realtime/ice-servers`, {
      method: 'GET',
      headers: {
        Authorization: `Basic ${base64ApiKey}`,
      },
    });
    if (!response.ok) {
      return [];
    }
    const data = (await response.json()) as { ice_servers?: InworldIceServer[] };
    return Array.isArray(data.ice_servers) ? data.ice_servers : [];
  } catch {
    return [];
  }
}

export async function createInworldRealtimeToken(overrides?: {
  llmModel?: string;
  ttsModel?: string;
  voice?: string;
  instructions?: string;
}): Promise<InworldTokenResponse> {
  if (!config.inworld.apiKey) {
    throw new Error('INWORLD_API_KEY não configurada no servidor.');
  }

  const host = config.inworld.apiHost;
  const [iceServers, minted] = await Promise.all([
    fetchInworldIceServers(host, config.inworld.apiKey),
    mintInworldSessionToken(host, config.inworld.apiKey),
  ]);

  return {
    provider: 'inworld',
    token: minted.token,
    expirationTime: minted.expirationTime,
    iceServers,
    callsUrl: `https://${host}/v1/realtime/calls`,
    llmModel: overrides?.llmModel || config.inworld.llmModel,
    ttsModel: overrides?.ttsModel || config.inworld.ttsModel,
    voice: overrides?.voice || config.inworld.voice,
    instructions: overrides?.instructions || config.inworld.prompt || config.systemPrompt,
  };
}
