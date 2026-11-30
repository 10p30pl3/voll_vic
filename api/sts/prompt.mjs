import { timingSafeEqual } from 'node:crypto';
import { applyCors, readJsonBody, sendJson } from '../_lib/http.mjs';
import { getDefaultPrompt, loadStoredPrompt, saveStoredPrompt } from '../_lib/promptStore.mjs';

function isPasswordAuthorized(req) {
  const expected = process.env.ADMIN_PASSWORD?.trim();
  if (!expected) return true;

  const provided = String(req.headers['x-admin-password'] || '').trim();
  if (!provided) return false;

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Password');
  if (!applyCors(req, res)) return;

  const requiresPassword = Boolean(process.env.ADMIN_PASSWORD?.trim());

  if (req.method === 'GET') {
    try {
      const record = await loadStoredPrompt({ bypassCache: true });
      sendJson(res, 200, {
        ...record,
        requiresPassword,
      });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Erro ao carregar prompt.',
      });
    }
    return;
  }

  if (req.method === 'POST') {
    if (!isPasswordAuthorized(req)) {
      sendJson(res, 401, { error: 'Senha de administrador inválida ou ausente (ADMIN_PASSWORD).' });
      return;
    }

    try {
      const body = await readJsonBody(req);
      const promptToSave = body?.reset ? getDefaultPrompt() : body?.prompt;
      const saved = await saveStoredPrompt(promptToSave);
      sendJson(res, 200, {
        ...saved,
        requiresPassword,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar prompt no Vercel Blob.';
      const status = msg.includes('não configurada') ? 503 : 400;
      sendJson(res, status, { error: msg });
    }
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed' });
}
