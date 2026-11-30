import type { IncomingMessage, ServerResponse } from 'node:http';
import { createInworldRealtimeToken } from '../../../server/providers/inworld.js';
import { applyCors, checkRateLimit, readJsonBody, sendJson } from '../../_lib/http.js';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!applyCors(req, res)) return;
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!checkRateLimit(req, res)) return;

  try {
    const body = await readJsonBody<{
      llmModel?: string;
      ttsModel?: string;
      voice?: string;
      instructions?: string;
    }>(req);
    const payload = await createInworldRealtimeToken(body);
    sendJson(res, 200, payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao gerar token Inworld AI.';
    const status = message.includes('não configurada') ? 503 : 502;
    sendJson(res, status, { error: message });
  }
}
