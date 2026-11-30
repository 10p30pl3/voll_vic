import { applyCors, getConfig, sendJson } from '../_lib/http.mjs';

export default function handler(req, res) {
  if (!applyCors(req, res)) return;
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const cfg = getConfig();
  sendJson(res, 200, {
    ok: true,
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
