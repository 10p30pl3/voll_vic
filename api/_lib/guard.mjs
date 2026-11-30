// Proteções antes de emitir token de sessão de voz:
//  1. Captcha Cloudflare Turnstile (se TURNSTILE_SECRET_KEY estiver definido)
//  2. Limites compartilhados no Redis (por minuto/IP, por dia/visitante,
//     por dia/IP e teto diário global). Sem Redis, cai para memória local.
// Requisições com X-Admin-Password válido (página de teste) pulam tudo.

import { isAdminAuthorized, sendJson } from './http.mjs';
import { isRedisConfigured, redisExec } from './redis.mjs';

const DAY_TTL_SEC = 26 * 60 * 60;
const memoryBuckets = new Map();

function intEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

export function getGuardConfig() {
  return {
    maxCallSeconds: intEnv('MAX_CALL_SECONDS', 60),
    burstWindowSec: Math.max(1, Math.round(intEnv('RATE_LIMIT_WINDOW_MS', 60_000) / 1000)),
    burstMax: intEnv('RATE_LIMIT_MAX_REQUESTS', 5),
    visitorDailyMax: intEnv('LIMIT_CALLS_PER_VISITOR_DAY', 3),
    ipDailyMax: intEnv('LIMIT_CALLS_PER_IP_DAY', 10),
    globalDailyMax: intEnv('LIMIT_CALLS_GLOBAL_DAY', 300),
    turnstileSecret: process.env.TURNSTILE_SECRET_KEY?.trim() || '',
    turnstileSiteKey: process.env.TURNSTILE_SITE_KEY?.trim() || '',
  };
}

export function getClientIp(req) {
  const h = req.headers;
  const first = (v) => (typeof v === 'string' ? v.split(',')[0]?.trim() : undefined);
  // Na Vercel, x-real-ip / x-vercel-forwarded-for são definidos pela plataforma
  return (
    first(h['x-real-ip']) ||
    first(h['x-vercel-forwarded-for']) ||
    first(h['x-forwarded-for']) ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}

function getVisitorId(req) {
  const raw = String(req.headers['x-visitor-id'] || '').trim();
  return /^[A-Za-z0-9_-]{8,64}$/.test(raw) ? raw : '';
}

// Dia no fuso de São Paulo, para o limite diário virar à meia-noite local
function dayKey() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

async function verifyTurnstile(secret, token, ip) {
  if (!token) return false;
  try {
    const form = new URLSearchParams({ secret, response: token });
    if (ip && ip !== 'unknown') form.set('remoteip', ip);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(5000),
    });
    const data = await res.json();
    return data?.success === true;
  } catch (err) {
    console.warn('[voll-vic] Turnstile indisponível:', err?.message || err);
    return false;
  }
}

/**
 * Incrementa contadores e devolve o valor atual de cada um.
 * @param {Array<{key: string, ttlSec: number}>} counters
 */
async function incrementCounters(counters) {
  if (isRedisConfigured()) {
    try {
      const cmds = [];
      for (const c of counters) {
        cmds.push(['SET', c.key, 0, 'EX', c.ttlSec, 'NX']);
        cmds.push(['INCR', c.key]);
      }
      const results = await redisExec(cmds);
      return counters.map((_, i) => Number(results[i * 2 + 1]));
    } catch (err) {
      console.warn('[voll-vic] Redis indisponível, usando limite em memória:', err?.message || err);
    }
  }

  const now = Date.now();
  return counters.map((c) => {
    const b = memoryBuckets.get(c.key);
    if (!b || b.resetAt <= now) {
      memoryBuckets.set(c.key, { count: 1, resetAt: now + c.ttlSec * 1000 });
      return 1;
    }
    b.count += 1;
    return b.count;
  });
}

const LIMIT_MESSAGES = {
  burst: 'Muitas tentativas seguidas. Aguarde um instante e tente de novo.',
  visitor: 'Você atingiu o limite de chamadas de voz de hoje. Continue pelo WhatsApp que nosso time te atende.',
  ip: 'Limite de chamadas de voz desta rede atingido hoje. Continue pelo WhatsApp que nosso time te atende.',
  global: 'As chamadas de voz estão indisponíveis no momento. Fale com a gente pelo WhatsApp.',
};

/**
 * Retorna true se a requisição pode receber um token; caso contrário já
 * respondeu (403/429) e o handler deve parar.
 */
export async function guardTokenRequest(req, res) {
  if (isAdminAuthorized(req)) return true;

  const cfg = getGuardConfig();
  const ip = getClientIp(req);

  if (cfg.turnstileSecret) {
    const token = String(req.headers['x-turnstile-token'] || '').trim();
    if (!(await verifyTurnstile(cfg.turnstileSecret, token, ip))) {
      sendJson(res, 403, {
        error: 'Não foi possível confirmar que você é humano. Recarregue a página e tente de novo.',
        code: 'CAPTCHA_FAILED',
      });
      return false;
    }
  }

  const day = dayKey();
  const visitorId = getVisitorId(req);
  const checks = [];
  if (cfg.burstMax > 0) {
    checks.push({ scope: 'burst', key: `vic:rl:burst:${ip}`, ttlSec: cfg.burstWindowSec, max: cfg.burstMax });
  }
  if (cfg.visitorDailyMax > 0 && visitorId) {
    checks.push({ scope: 'visitor', key: `vic:rl:vid:${day}:${visitorId}`, ttlSec: DAY_TTL_SEC, max: cfg.visitorDailyMax });
  }
  if (cfg.ipDailyMax > 0) {
    checks.push({ scope: 'ip', key: `vic:rl:ip:${day}:${ip}`, ttlSec: DAY_TTL_SEC, max: cfg.ipDailyMax });
  }
  if (cfg.globalDailyMax > 0) {
    checks.push({ scope: 'global', key: `vic:rl:global:${day}`, ttlSec: DAY_TTL_SEC, max: cfg.globalDailyMax });
  }
  if (checks.length === 0) return true;

  const counts = await incrementCounters(checks);
  const exceeded = checks.find((c, i) => counts[i] > c.max);
  if (exceeded) {
    if (exceeded.scope === 'burst') res.setHeader('Retry-After', String(cfg.burstWindowSec));
    sendJson(res, 429, {
      error: LIMIT_MESSAGES[exceeded.scope],
      code: 'LIMIT_REACHED',
      scope: exceeded.scope,
    });
    return false;
  }
  return true;
}
