// Cliente Redis mínimo compartilhado entre as instâncias da Vercel.
// Suporta:
//  - Upstash / Vercel KV via REST: KV_REST_API_URL + KV_REST_API_TOKEN
//    (ou UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN)
//  - Redis via TCP: REDIS_URL (ex.: Redis Cloud pelo Marketplace da Vercel)
// Sem nenhuma dessas variáveis, isRedisConfigured() retorna false e o
// chamador usa o fallback em memória.

let tcpClientPromise = null;

function restConfig() {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim();
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
}

function tcpUrl() {
  return (process.env.REDIS_URL || process.env.KV_URL || '').trim();
}

export function isRedisConfigured() {
  return Boolean(restConfig() || tcpUrl());
}

async function getTcpClient() {
  if (!tcpClientPromise) {
    tcpClientPromise = (async () => {
      const { createClient } = await import('redis');
      const client = createClient({
        url: tcpUrl(),
        socket: { connectTimeout: 3000, reconnectStrategy: (retries) => Math.min(retries * 200, 2000) },
      });
      client.on('error', (err) => console.warn('[voll-vic] Redis:', err?.message || err));
      await client.connect();
      return client;
    })().catch((err) => {
      tcpClientPromise = null;
      throw err;
    });
  }
  return tcpClientPromise;
}

/**
 * Executa comandos em sequência atômica (MULTI/EXEC ou pipeline REST).
 * @param {Array<Array<string|number>>} commands
 * @returns {Promise<unknown[]>} resultado de cada comando
 */
export async function redisExec(commands) {
  const args = commands.map((cmd) => cmd.map(String));
  const rest = restConfig();

  if (rest) {
    const res = await fetch(`${rest.url}/multi-exec`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${rest.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) {
      throw new Error(`Redis REST falhou (${res.status})`);
    }
    const data = await res.json();
    return data.map((item) => {
      if (item?.error) throw new Error(`Redis: ${item.error}`);
      return item?.result;
    });
  }

  const client = await getTcpClient();
  const multi = client.multi();
  for (const cmd of args) multi.addCommand(cmd);
  return multi.exec();
}
