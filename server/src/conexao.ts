import "dotenv/config";
import { Pool, type PoolConfig } from "pg";

// Banco na própria máquina (PostgreSQL local) ou gerenciado (Supabase)?
export function ehBancoLocal(connectionString: string | undefined): boolean {
  if (!connectionString) {
    return true;
  }
  const host = new URL(connectionString).hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
}

// Monta a configuração do pool a partir do DATABASE_URL.
// Banco gerenciado (Supabase): conexão com SSL e poucas conexões por instância,
// porque na Vercel cada função abre o seu próprio pool.
export function configuracaoDoPool(connectionString: string | undefined): PoolConfig {
  const maximo = Number(process.env.PG_POOL_MAX) || (process.env.VERCEL ? 3 : 10);

  if (!connectionString || ehBancoLocal(connectionString)) {
    return { connectionString, max: maximo };
  }

  // O sslmode da URL sobrescreveria a opção ssl abaixo, então ele sai da URL.
  // O Supabase usa um certificado próprio: a conexão é criptografada, sem conferir a cadeia.
  const url = new URL(connectionString);
  url.searchParams.delete("sslmode");
  return {
    connectionString: url.toString(),
    ssl: { rejectUnauthorized: false },
    max: maximo,
  };
}

export const pool = new Pool(configuracaoDoPool(process.env.DATABASE_URL));
