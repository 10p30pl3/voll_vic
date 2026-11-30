import type { IncomingMessage, ServerResponse } from 'node:http';
import { config } from '../../server/config.js';

type Req = IncomingMessage & { body?: unknown; ip?: string };

const buckets = new Map<string, { count: number; resetAt: number }>();

export function applyCors(req: Req, res: ServerResponse): boolean {
  const origin = req.headers.origin;
  const allowAll = config.allowedOrigins.includes('*');

  const dynamicVercelOrigins = [
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
  ].filter(Boolean);

  const isAllowed =
    !origin ||
    allowAll ||
    config.allowedOrigins.includes(origin) ||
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

export function checkRateLimit(req: Req, res: ServerResponse): boolean {
  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined) ||
    req.socket?.remoteAddress ||
    'unknown';

  const now = Date.now();
  const existing = buckets.get(ip);

  if (!existing || existing.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + config.rateLimit.windowMs });
    return true;
  }

  if (existing.count >= config.rateLimit.maxRequests) {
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

export async function readJsonBody<T = Record<string, unknown>>(req: Req): Promise<T> {
  if (req.body && typeof req.body === 'object') {
    return req.body as T;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as T;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {} as T;
  return JSON.parse(raw) as T;
}

export function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}
