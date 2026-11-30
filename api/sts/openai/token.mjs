import {
  VIC_REALTIME_TOOLS,
  applyCors,
  getConfig,
  readAdminOverrides,
  sendJson,
} from '../../_lib/http.mjs';
import { getGuardConfig, guardTokenRequest } from '../../_lib/guard.mjs';
import { loadStoredPrompt } from '../../_lib/promptStore.mjs';

export default async function handler(req, res) {
  if (!applyCors(req, res)) return;
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!(await guardTokenRequest(req, res))) return;

  try {
    const cfg = getConfig();
    if (!cfg.openai.apiKey) {
      sendJson(res, 503, { error: 'OPENAI_API_KEY não configurada no servidor.' });
      return;
    }

    const body = await readAdminOverrides(req);
    const model = body?.model || cfg.openai.model;
    const voice = body?.voice || cfg.openai.voice;
    const rawPromptId = (body?.promptId || cfg.openai.promptId || '').trim();
    const promptId = rawPromptId.startsWith('pmpt_') ? rawPromptId : '';
    const promptVersion = (body?.promptVersion || cfg.openai.promptVersion || '').trim();

    const session = {
      type: 'realtime',
      model,
      audio: { output: { voice } },
      tools: VIC_REALTIME_TOOLS,
      tool_choice: 'auto',
    };

    if (promptId) {
      session.prompt = promptVersion ? { id: promptId, version: promptVersion } : { id: promptId };
      if (body?.instructions) {
        session.instructions = body.instructions;
      }
    } else {
      const stored = body?.instructions ? null : await loadStoredPrompt();
      session.instructions = body?.instructions || stored?.prompt || cfg.systemPrompt;
    }

    const response = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.openai.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        // Token curto: só serve para iniciar a chamada logo em seguida
        expires_after: { anchor: 'created_at', seconds: 60 },
        session,
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      sendJson(res, 502, {
        error: `OpenAI /v1/realtime/client_secrets falhou (${response.status}): ${details}`,
      });
      return;
    }

    const data = await response.json();
    const clientSecret = data.value ?? data.client_secret?.value;
    const expiresAt = data.expires_at ?? data.client_secret?.expires_at ?? null;

    if (!clientSecret) {
      sendJson(res, 502, { error: 'Resposta da OpenAI não retornou client secret efêmero.' });
      return;
    }

    sendJson(res, 200, {
      maxCallSeconds: getGuardConfig().maxCallSeconds,
      provider: 'openai',
      clientSecret,
      expiresAt,
      callsUrl: 'https://api.openai.com/v1/realtime/calls',
      model,
      voice,
      promptId: promptId || null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao gerar token OpenAI.';
    sendJson(res, 502, { error: message });
  }
}
