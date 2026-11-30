import { get, put } from '@vercel/blob';
import { VIC_SYSTEM_PROMPT } from './prompt.mjs';

const BLOB_PATH = 'vic/prompt.json';
const CACHE_TTL_MS = 10_000;

let cachedRecord = null;
let cachedAt = 0;

export function isBlobConfigured() {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN?.trim() || process.env.BLOB_STORE_ID?.trim()
  );
}

export function getDefaultPrompt() {
  return process.env.VOLL_SYSTEM_PROMPT?.trim() || VIC_SYSTEM_PROMPT;
}

export async function loadStoredPrompt({ bypassCache = false } = {}) {
  const defaultSource = process.env.VOLL_SYSTEM_PROMPT?.trim() ? 'env' : 'default';

  if (!isBlobConfigured()) {
    return {
      prompt: getDefaultPrompt(),
      version: 0,
      updatedAt: null,
      source: defaultSource,
      blobConfigured: false,
      history: [],
    };
  }

  if (!bypassCache && cachedRecord && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedRecord;
  }

  try {
    const result = await get(BLOB_PATH, { access: 'private', useCache: false });
    if (result && result.statusCode === 200 && result.stream) {
      const text = await new Response(result.stream).text();
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed.prompt === 'string' && parsed.prompt.trim()) {
        cachedRecord = {
          prompt: parsed.prompt,
          version: Number(parsed.version || 1),
          updatedAt: parsed.updatedAt || null,
          source: 'blob',
          blobConfigured: true,
          history: Array.isArray(parsed.history) ? parsed.history : [],
        };
        cachedAt = Date.now();
        return cachedRecord;
      }
    }
  } catch (err) {
    // BlobNotFoundError on first run is expected; fall back to default prompt
    const name = err?.name || '';
    if (name !== 'BlobNotFoundError') {
      console.warn('[voll-vic] Erro ao ler prompt no Vercel Blob:', err?.message || err);
    }
  }

  return {
    prompt: getDefaultPrompt(),
    version: 0,
    updatedAt: null,
    source: defaultSource,
    blobConfigured: true,
    history: [],
  };
}

export async function saveStoredPrompt(newPrompt) {
  if (!isBlobConfigured()) {
    throw new Error('Vercel Blob não conectado (BLOB_STORE_ID ou BLOB_READ_WRITE_TOKEN ausente).');
  }

  const trimmed = String(newPrompt || '').trim();
  if (!trimmed) {
    throw new Error('O prompt não pode ficar vazio.');
  }

  const current = await loadStoredPrompt({ bypassCache: true });
  const nextVersion = (current.version || 0) + 1;
  const nowIso = new Date().toISOString();

  const nextHistory = Array.isArray(current.history) ? [...current.history] : [];
  if (current.source === 'blob' && current.prompt && current.prompt !== trimmed) {
    nextHistory.unshift({
      version: current.version,
      updatedAt: current.updatedAt,
      prompt: current.prompt,
    });
  }

  const payload = {
    prompt: trimmed,
    version: nextVersion,
    updatedAt: nowIso,
    history: nextHistory.slice(0, 10),
  };

  await put(BLOB_PATH, JSON.stringify(payload, null, 2), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json; charset=utf-8',
  });

  cachedRecord = {
    ...payload,
    source: 'blob',
    blobConfigured: true,
  };
  cachedAt = Date.now();

  return cachedRecord;
}
