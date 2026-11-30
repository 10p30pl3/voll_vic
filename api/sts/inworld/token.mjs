import { createHmac, randomBytes } from 'node:crypto';
import {
  VIC_REALTIME_TOOLS,
  applyCors,
  getConfig,
  readAdminOverrides,
  sendJson,
} from '../../_lib/http.mjs';
import { getGuardConfig, guardTokenRequest } from '../../_lib/guard.mjs';
import { loadStoredPrompt } from '../../_lib/promptStore.mjs';

function formatUtcDateTime(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds())
  );
}

function decodeBase64Key(base64Key) {
  const decoded = Buffer.from(base64Key, 'base64').toString('utf8');
  const idx = decoded.indexOf(':');
  if (idx <= 0 || idx === decoded.length - 1) {
    throw new Error('INWORLD_API_KEY inválida (esperado Base64 de key:secret).');
  }
  return { apiKey: decoded.slice(0, idx), apiSecret: decoded.slice(idx + 1) };
}

function computeIw1Signature(apiSecret, params) {
  let sig = `IW1${apiSecret}`;
  for (const param of params) {
    sig = createHmac('sha256', sig).update(param).digest('hex');
  }
  return createHmac('sha256', sig).update('iw1_request').digest('hex');
}

async function mintSessionToken(host, base64ApiKey) {
  const { apiKey, apiSecret } = decodeBase64Key(base64ApiKey);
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
    body: JSON.stringify({ key: apiKey, resources: [] }),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(`Inworld token:generate falhou (${response.status}): ${details}`);
  }

  const data = await response.json();
  if (!data.token) {
    throw new Error('Resposta da Inworld não retornou session token.');
  }
  return { token: data.token, expirationTime: data.expirationTime ?? null };
}

async function fetchIceServers(host, base64ApiKey) {
  try {
    const res = await fetch(`https://${host}/v1/realtime/ice-servers`, {
      method: 'GET',
      headers: { Authorization: `Basic ${base64ApiKey}` },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.ice_servers) ? data.ice_servers : [];
  } catch {
    return [];
  }
}

export default async function handler(req, res) {
  if (!applyCors(req, res)) return;
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!(await guardTokenRequest(req, res))) return;

  try {
    const cfg = getConfig();
    if (!cfg.inworld.apiKey) {
      sendJson(res, 503, { error: 'INWORLD_API_KEY não configurada no servidor.' });
      return;
    }

    const body = await readAdminOverrides(req);
    const host = cfg.inworld.apiHost;
    const [iceServers, minted, stored] = await Promise.all([
      fetchIceServers(host, cfg.inworld.apiKey),
      mintSessionToken(host, cfg.inworld.apiKey),
      body?.instructions || cfg.inworld.prompt ? Promise.resolve(null) : loadStoredPrompt(),
    ]);

    sendJson(res, 200, {
      maxCallSeconds: getGuardConfig().maxCallSeconds,
      provider: 'inworld',
      token: minted.token,
      expirationTime: minted.expirationTime,
      iceServers,
      callsUrl: `https://${host}/v1/realtime/calls`,
      llmModel: body?.llmModel || cfg.inworld.llmModel,
      ttsModel: body?.ttsModel || cfg.inworld.ttsModel,
      voice: body?.voice || cfg.inworld.voice,
      instructions: body?.instructions || cfg.inworld.prompt || stored?.prompt || cfg.systemPrompt,
      tools: VIC_REALTIME_TOOLS,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao gerar token Inworld AI.';
    sendJson(res, 502, { error: message });
  }
}
