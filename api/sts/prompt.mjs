import {
  applyCors,
  isAdminAuthorized,
  isAdminConfigured,
  readJsonBody,
  sendJson,
} from '../_lib/http.mjs';
import { getDefaultPrompt, loadStoredPrompt, saveStoredPrompt } from '../_lib/promptStore.mjs';

/**
 * Leitura e escrita do prompt da Vic. Uso exclusivo da página de teste interna.
 * Falha fechado: sem ADMIN_PASSWORD configurado, o endpoint fica indisponível;
 * com ADMIN_PASSWORD, GET e POST exigem o header X-Admin-Password.
 */
function ensureAdmin(req, res) {
  if (!isAdminConfigured()) {
    sendJson(res, 503, {
      error: 'ADMIN_PASSWORD não configurada no servidor. O editor de prompt está desativado.',
      requiresPassword: true,
      adminConfigured: false,
    });
    return false;
  }
  if (!isAdminAuthorized(req)) {
    sendJson(res, 401, {
      error: 'Senha de administrador inválida ou ausente.',
      requiresPassword: true,
      adminConfigured: true,
    });
    return false;
  }
  return true;
}

export default async function handler(req, res) {
  if (!applyCors(req, res)) return;

  if (req.method !== 'GET' && req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  if (!ensureAdmin(req, res)) return;

  if (req.method === 'GET') {
    try {
      const record = await loadStoredPrompt({ bypassCache: true });
      sendJson(res, 200, { ...record, requiresPassword: true });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Erro ao carregar prompt.',
      });
    }
    return;
  }

  try {
    const body = await readJsonBody(req);
    const promptToSave = body?.reset ? getDefaultPrompt() : body?.prompt;
    const saved = await saveStoredPrompt(promptToSave);
    sendJson(res, 200, { ...saved, requiresPassword: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao salvar prompt no Vercel Blob.';
    const status = msg.includes('não conectado') ? 503 : 400;
    sendJson(res, status, { error: msg });
  }
}
