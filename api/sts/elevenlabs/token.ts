import type { IncomingMessage, ServerResponse } from 'node:http';
import { createElevenLabsWebRTCToken } from '../../../server/providers/elevenlabs.js';
import { applyCors, checkRateLimit, readJsonBody, sendJson } from '../../_lib/http.js';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!applyCors(req, res)) return;
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!checkRateLimit(req, res)) return;

  try {
    const body = await readJsonBody<{ agentId?: string }>(req);
    const payload = await createElevenLabsWebRTCToken(body);
    sendJson(res, 200, payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao gerar token ElevenLabs.';
    const status = message.includes('não configurad') ? 503 : 502;
    sendJson(res, status, { error: message });
  }
}
