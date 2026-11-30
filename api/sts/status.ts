import type { IncomingMessage, ServerResponse } from 'node:http';
import { config, getProviderAvailability } from '../../server/config.js';
import { applyCors, sendJson } from '../_lib/http.js';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  if (!applyCors(req, res)) return;
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  sendJson(res, 200, {
    ok: true,
    defaultProvider: config.defaultProvider,
    providers: getProviderAvailability(),
  });
}
