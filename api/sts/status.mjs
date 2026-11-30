import { applyCors, getConfig, sendJson } from '../_lib/http.mjs';
import { getGuardConfig } from '../_lib/guard.mjs';
import { isRedisConfigured } from '../_lib/redis.mjs';

export default function handler(req, res) {
  if (!applyCors(req, res)) return;
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const cfg = getConfig();
  const guard = getGuardConfig();
  sendJson(res, 200, {
    ok: true,
    maxCallSeconds: guard.maxCallSeconds,
    // Site key do Turnstile é pública por natureza (vai para o navegador)
    turnstileSiteKey: guard.turnstileSecret ? guard.turnstileSiteKey || null : null,
    limits: {
      sharedStore: isRedisConfigured(),
      captcha: Boolean(guard.turnstileSecret),
    },
    defaultProvider: cfg.defaultProvider,
    providers: {
      openai: Boolean(cfg.openai.apiKey),
      elevenlabs: Boolean(cfg.elevenlabs.apiKey && cfg.elevenlabs.agentId),
      inworld: Boolean(cfg.inworld.apiKey),
    },
    openai: {
      model: cfg.openai.model,
      voice: cfg.openai.voice,
      usingPromptTemplate: Boolean(cfg.openai.promptId),
    },
    elevenlabs: {
      hasAgentId: Boolean(cfg.elevenlabs.agentId),
    },
    inworld: {
      llmModel: cfg.inworld.llmModel,
      ttsModel: cfg.inworld.ttsModel,
      voice: cfg.inworld.voice,
      usingCustomPrompt: Boolean(cfg.inworld.prompt),
    },
  });
}
