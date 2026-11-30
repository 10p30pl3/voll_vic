// Proteções do lado do navegador: ID anônimo do visitante, configuração
// pública do servidor (limite de duração, captcha) e Cloudflare Turnstile.

const VISITOR_KEY = 'voll_vic_vid';
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export interface ServerGuardStatus {
  maxCallSeconds: number;
  turnstileSiteKey: string | null;
}

interface TurnstileApi {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let memoryVisitorId = '';

function randomId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** ID anônimo e persistente do navegador, usado só para limitar chamadas por dia. */
export function getVisitorId(): string {
  try {
    let id = window.localStorage.getItem(VISITOR_KEY) || '';
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
      id = randomId();
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    if (!memoryVisitorId) memoryVisitorId = randomId();
    return memoryVisitorId;
  }
}

const statusCache = new Map<string, Promise<ServerGuardStatus>>();

export function fetchGuardStatus(apiBase: string): Promise<ServerGuardStatus> {
  let pending = statusCache.get(apiBase);
  if (!pending) {
    pending = fetch(`${apiBase}/api/sts/status`)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}))
      .then((data: { maxCallSeconds?: unknown; turnstileSiteKey?: unknown }) => ({
        maxCallSeconds: typeof data.maxCallSeconds === 'number' ? data.maxCallSeconds : 0,
        turnstileSiteKey: typeof data.turnstileSiteKey === 'string' ? data.turnstileSiteKey : null,
      }));
    statusCache.set(apiBase, pending);
    // Falhas não ficam em cache
    pending.then((s) => {
      if (!s.maxCallSeconds && !s.turnstileSiteKey) statusCache.delete(apiBase);
    });
  }
  return pending;
}

let turnstileScript: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!turnstileScript) {
    turnstileScript = new Promise<TurnstileApi>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = TURNSTILE_SRC;
      script.async = true;
      script.onload = () =>
        window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile indisponível'));
      script.onerror = () => reject(new Error('Não foi possível carregar a verificação anti-robô.'));
      document.head.appendChild(script);
    }).catch((err) => {
      turnstileScript = null;
      throw err;
    });
  }
  return turnstileScript;
}

/**
 * Executa o Turnstile e devolve um token de uso único.
 * Na maioria das vezes é invisível; quando o Cloudflare pede interação,
 * a caixinha aparece acima do widget.
 */
export async function getTurnstileToken(siteKey: string, accentOffsetBottom = 24): Promise<string> {
  const api = await loadTurnstile();

  // Fica no light DOM (fora do Shadow DOM) para o iframe do Cloudflare funcionar
  const host = document.createElement('div');
  host.setAttribute('data-voll-turnstile', '');
  host.style.cssText = `position:fixed;z-index:2147483647;left:50%;transform:translateX(-50%);bottom:${
    accentOffsetBottom + 96
  }px;`;
  document.body.appendChild(host);

  let widgetId = '';
  try {
    return await new Promise<string>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('A verificação anti-robô demorou demais. Tente de novo.')),
        45_000
      );
      widgetId = api.render(host, {
        sitekey: siteKey,
        appearance: 'interaction-only',
        language: 'pt-br',
        callback: (token: string) => {
          clearTimeout(timeout);
          resolve(token);
        },
        'error-callback': () => {
          clearTimeout(timeout);
          reject(new Error('Não foi possível confirmar que você é humano. Tente de novo.'));
        },
      });
    });
  } finally {
    try {
      if (widgetId) api.remove(widgetId);
    } catch {
      // ignore
    }
    host.remove();
  }
}
