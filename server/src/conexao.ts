import "dotenv/config";
import { Pool, type PoolConfig } from "pg";

// Monta a configuração do pool a partir do DATABASE_URL (Supabase).
// Poucas conexões por instância, porque na Vercel cada função abre o seu próprio pool.
export function configuracaoDoPool(connectionString: string | undefined): PoolConfig {
  const maximo = Number(process.env.PG_POOL_MAX) || (process.env.VERCEL ? 3 : 10);

  if (!connectionString) {
    return { max: maximo };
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
