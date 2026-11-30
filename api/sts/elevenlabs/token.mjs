import { applyCors, getConfig, readAdminOverrides, sendJson } from '../../_lib/http.mjs';
import { getGuardConfig, guardTokenRequest } from '../../_lib/guard.mjs';

export default async function handler(req, res) {
  if (!applyCors(req, res)) return;
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!(await guardTokenRequest(req, res))) return;

  try {
    const cfg = getConfig();
    if (!cfg.elevenlabs.apiKey) {
      sendJson(res, 503, { error: 'ELEVENLABS_API_KEY não configurada no servidor.' });
      return;
    }

    const body = await readAdminOverrides(req);
    const agentId = body?.agentId || cfg.elevenlabs.agentId;
    if (!agentId) {
      sendJson(res, 503, { error: 'ELEVENLABS_AGENT_ID não configurado no servidor.' });
      return;
    }

    const url = new URL('https://api.elevenlabs.io/v1/convai/conversation/token');
    url.searchParams.set('agent_id', agentId);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { 'xi-api-key': cfg.elevenlabs.apiKey },
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      sendJson(res, 502, {
        error: `ElevenLabs /v1/convai/conversation/token falhou (${response.status}): ${details}`,
      });
      return;
    }

    const data = await response.json();
    if (!data.token) {
      sendJson(res, 502, { error: 'Resposta da ElevenLabs não retornou conversation token.' });
      return;
    }

    sendJson(res, 200, {
      maxCallSeconds: getGuardConfig().maxCallSeconds,
      provider: 'elevenlabs',
      conversationToken: data.token,
      agentId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao gerar token ElevenLabs.';
    sendJson(res, 502, { error: message });
  }
}
