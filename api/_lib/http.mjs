const DEFAULT_SYSTEM_PROMPT =
  'Você é a Vic, SDR de voz oficial da Voll Solutions (vollsolutions.com.br). ' +
  'Ajude visitantes e empresas a entenderem as soluções da Voll: Voll 360° (atendimento omnichannel), ' +
  'Voll Flows (agentes de IA), Voll Workflows, Voll AI Suite, WhatsApp Business API e WhatsApp Business Calling API. ' +
  'Fale em português do Brasil de forma natural, calorosa, objetiva e concisa (respostas curtas de 1 a 3 frases). ' +
  'Quando o visitante demonstrar interesse comercial, convide-o a falar com um especialista pelo telefone (11) 5282-3865 ou comercial@vollsolutions.com.br.';

const buckets = new Map();

export function getConfig() {
  const rawOrigins = process.env.ALLOWED_ORIGINS?.trim();
  const allowedOrigins = rawOrigins
    ? rawOrigins.split(',').map((o) => o.trim()).filter(Boolean)
    : [
        'https://vollsolutions.com.br',
        'https://www.vollsolutions.com.br',
        'http://localhost:3000',
        'http://127.0.0.1:3000',
      ];

  const rawProvider = process.env.DEFAULT_PROVIDER?.trim();
  const defaultProvider =
    rawProvider === 'elevenlabs' || rawProvider === 'inworld' || rawProvider === 'openai'
      ? rawProvider
      : 'openai';

  return {
    allowedOrigins,
    defaultProvider,
    rateLimit: {
      windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000),
      maxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS || 20),
    },
    systemPrompt: process.env.VOLL_SYSTEM_PROMPT || DEFAULT_SYSTEM_PROMPT,
    openai: {
      apiKey: process.env.OPENAI_API_KEY?.trim() || '',
      model: process.env.OPENAI_REALTIME_MODEL?.trim() || 'gpt-realtime',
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
  };
}

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function applyCors(req, res) {
  const cfg = getConfig();
  const origin = req.headers.origin;
  const allowAll = cfg.allowedOrigins.includes('*');

  const dynamicVercelOrigins = [
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
  ].filter(Boolean);

  const isAllowed =
    !origin ||
    allowAll ||
    cfg.allowedOrigins.includes(origin) ||
    dynamicVercelOrigins.includes(origin);

  if (!isAllowed) {
    sendJson(res, 403, { error: `Origem não autorizada pelo CORS: ${origin}` });
    return false;
  }

  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', allowAll ? '*' : origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return false;
  }

  return true;
}

export function checkRateLimit(req, res) {
  const cfg = getConfig();
  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined) ||
    req.socket?.remoteAddress ||
    'unknown';

  const now = Date.now();
  const existing = buckets.get(ip);

  if (!existing || existing.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + cfg.rateLimit.windowMs });
    return true;
  }

  if (existing.count >= cfg.rateLimit.maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    sendJson(res, 429, {
      error: 'Muitas solicitações de sessão. Tente novamente em instantes.',
      retryAfterSec,
    });
    return false;
  }

  existing.count += 1;
  return true;
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}
