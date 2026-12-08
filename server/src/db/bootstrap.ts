import { readFile } from "node:fs/promises";
import path from "node:path";
import type { QueryResultRow } from "pg";
import { gerarHashSenha } from "../auth/senha";
import { ehBancoLocal, pool } from "../conexao";

interface UsuarioIdRow extends QueryResultRow {
  id: string;
}

function raizProjeto(): string {
  const diretorioAtual = process.cwd();
  return path.basename(diretorioAtual).toLowerCase() === "server"
    ? path.resolve(diretorioAtual, "..")
    : diretorioAtual;
}

export async function aplicarSchema(): Promise<void> {
  const arquivoSchema = path.join(raizProjeto(), "db", "schema.sql");
  const schema = await readFile(arquivoSchema, "utf8");
  await pool.query(schema);
}

export async function criarUsuarioTIInicial(): Promise<void> {
  const email = (process.env.INITIAL_TI_EMAIL || "ti@mediroom.local")
    .trim()
    .toLowerCase();
  const senha = process.env.INITIAL_TI_PASSWORD || "";

  const existente = await pool.query<UsuarioIdRow>(
    "SELECT id::text FROM usuarios WHERE email = $1",
    [email]
  );
  if (existente.rows.length > 0) {
    return;
  }
  if (!email.includes("@") || senha.length < 8) {
    throw new Error(
      "Configure INITIAL_TI_EMAIL e uma INITIAL_TI_PASSWORD com pelo menos 8 caracteres no server/.env."
    );
  }

  const senhaHash = await gerarHashSenha(senha);
  await pool.query(
    `INSERT INTO usuarios (nome, email, perfil, senha_hash)
     VALUES ($1, $2, 'TI', $3)`,
    ["Equipe de TI", email, senhaHash]
  );
}

export async function criarBancoSeNecessario(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Configure DATABASE_URL no server/.env.");
  }

  // Banco gerenciado (Supabase): o banco já existe e não se cria outro por SQL.
  if (!ehBancoLocal(connectionString)) {
    return;
  }

  const databaseUrl = new URL(connectionString);
  const databaseName = decodeURIComponent(databaseUrl.pathname.replace(/^\/+/, ""));
  if (!databaseName) {
    throw new Error("DATABASE_URL precisa incluir o nome do banco de dados.");
  }
  if (databaseName === "postgres") {
    throw new Error("DATABASE_URL deve apontar para o banco MediRoom, não para o banco padrão postgres.");
  }

  databaseUrl.pathname = "/postgres";
  const { Pool } = await import("pg");
  const maintenancePool = new Pool({ connectionString: databaseUrl.toString() });

  try {
    const resultado = await maintenancePool.query<{ datname: string }>(
      "SELECT datname FROM pg_database WHERE datname = $1",
      [databaseName]
    );
    if (resultado.rows.length === 0) {
      const nomeSeguro = databaseName.replace(/"/g, '""');
      try {
        await maintenancePool.query(`CREATE DATABASE "${nomeSeguro}"`);
      } catch (erro) {
        if (
          typeof erro !== "object" ||
          erro === null ||
          !("code" in erro) ||
          erro.code !== "42P04"
        ) {
          throw erro;
        }
      }
    }
  } finally {
    await maintenancePool.end();
  }
}
