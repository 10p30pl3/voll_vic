import path from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { config, getProviderAvailability } from './config.js';
import { getGuardConfig, guardTokenRequest } from '../api/_lib/guard.mjs';
import { isRedisConfigured } from '../api/_lib/redis.mjs';
import { createOpenAIRealtimeToken } from './providers/openai.js';
import { createElevenLabsWebRTCToken } from './providers/elevenlabs.js';
import { createInworldRealtimeToken } from './providers/inworld.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, __dirname.endsWith(path.join('dist', 'server')) ? '../..' : '..');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const allowAllOrigins = config.allowedOrigins.includes('*');

const corsMiddleware = cors({
  origin(origin, callback) {
    // Allow same-origin / non-browser requests (curl, server-side health checks)
    if (!origin || allowAllOrigins || config.allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error(`Origem não autorizada pelo CORS: ${origin}`));
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Password', 'X-Turnstile-Token', 'X-Visitor-Id'],
});

app.use(express.json({ limit: '32kb' }));

// Public widget bundle (allow cross-origin script loading from vollsolutions.com.br)
app.use(
  '/widget',
  (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=300');
    next();
  },
  express.static(path.join(projectRoot, 'dist', 'widget'))
);

// Páginas de teste internas: só fora de produção ou com INCLUDE_TEST_PAGES=1
const includeTestPages =
  process.env.NODE_ENV !== 'production' || process.env.INCLUDE_TEST_PAGES === '1';
if (includeTestPages) {
  app.use('/demo', express.static(path.join(projectRoot, 'demo')));
  app.get('/', (_req, res) => {
    res.sendFile(path.join(projectRoot, 'demo', 'index.html'));
  });
}

/**
 * Overrides de sessão só valem para requisições com X-Admin-Password válido.
 * Falha fechado: sem ADMIN_PASSWORD definido, o corpo da requisição é ignorado.
 */
function isAdminAuthorized(req: express.Request): boolean {
  const expected = process.env.ADMIN_PASSWORD?.trim();
  if (!expected) return false;
  const provided = String(req.headers['x-admin-password'] || '').trim();
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function adminOverrides(req: express.Request): Record<string, string | undefined> {
  if (!isAdminAuthorized(req)) return {};
  return (req.body ?? {}) as Record<string, string | undefined>;
}

// Health & provider capability status (never exposes secrets)
app.get('/api/sts/status', corsMiddleware, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    defaultProvider: config.defaultProvider,
    providers: getProviderAvailability(),
    maxCallSeconds: getGuardConfig().maxCallSeconds,
    turnstileSiteKey: getGuardConfig().turnstileSecret ? getGuardConfig().turnstileSiteKey || null : null,
    limits: { sharedStore: isRedisConfigured(), captcha: Boolean(getGuardConfig().turnstileSecret) },
  });
});

// Captcha + limites compartilhados (Redis) — mesma regra das funções Vercel
const tokenGuard: express.RequestHandler = (req, res, next) => {
  guardTokenRequest(req, res)
    .then((allowed) => {
      if (allowed) next();
    })
    .catch(next);
};

app.options('/api/sts/*', corsMiddleware);

// 1. OpenAI Realtime (gpt-realtime) — ephemeral key via /v1/realtime/client_secrets
app.post('/api/sts/openai/token', corsMiddleware, tokenGuard, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const { model, voice, instructions, promptId, promptVersion } = adminOverrides(req);
    const payload = await createOpenAIRealtimeToken({
      model,
      voice,
      instructions,
      promptId,
      promptVersion,
    });
    res.json({ ...payload, maxCallSeconds: getGuardConfig().maxCallSeconds });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao gerar token OpenAI.';
    const status = message.includes('não configurada') ? 503 : 502;
    res.status(status).json({ error: message });
  }
});

// 2. ElevenLabs Conversational AI — WebRTC token via /v1/convai/conversation/token
app.post('/api/sts/elevenlabs/token', corsMiddleware, tokenGuard, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const { agentId } = adminOverrides(req);
    const payload = await createElevenLabsWebRTCToken({ agentId });
    res.json({ ...payload, maxCallSeconds: getGuardConfig().maxCallSeconds });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao gerar token ElevenLabs.';
    const status = message.includes('não configurad') ? 503 : 502;
    res.status(status).json({ error: message });
  }
});

// 3. Inworld AI Realtime STS — ICE servers + ephemeral session JWT
app.post('/api/sts/inworld/token', corsMiddleware, tokenGuard, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const { llmModel, ttsModel, voice, instructions } = adminOverrides(req);
    const payload = await createInworldRealtimeToken({ llmModel, ttsModel, voice, instructions });
    res.json({ ...payload, maxCallSeconds: getGuardConfig().maxCallSeconds });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao gerar token Inworld AI.';
    const status = message.includes('não configurada') ? 503 : 502;
    res.status(status).json({ error: message });
  }
});

// CORS error handler
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ): void => {
    if (err.message.includes('CORS')) {
      res.status(403).json({ error: err.message });
      return;
    }
    next(err);
  }
);

if (!process.env.VERCEL) {
  app.listen(config.port, config.host, () => {
    const availability = getProviderAvailability();
    console.log(`[voll-voice-widget] Servidor rodando em http://${config.host}:${config.port}`);
    console.log(`[voll-voice-widget] Demo & Gerador de Snippet: http://localhost:${config.port}/`);
    console.log(
      `[voll-voice-widget] Provedores configurados: openai=${availability.openai}, elevenlabs=${availability.elevenlabs}, inworld=${availability.inworld}`
    );
  });
}

export default app;
