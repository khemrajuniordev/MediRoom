// Entrada da Vercel: cada requisição em /api/* chega aqui (veja vercel.json)
// e é atendida pelo mesmo app Express usado localmente.
//
// As tabelas são criadas uma vez no Supabase (db/schema.sql e db/seed.sql).
// O usuário de TI inicial precisa da senha com hash (scrypt), que o SQL puro não gera:
// por isso, se INITIAL_TI_EMAIL e INITIAL_TI_PASSWORD estiverem configuradas na Vercel,
// ele é criado aqui, na primeira requisição de cada instância, só se ainda não existir.
import type { IncomingMessage, ServerResponse } from "node:http";
import app from "../server/src/app";
import { criarUsuarioTIInicial } from "../server/src/db/bootstrap";

let preparacao: Promise<void> | null = null;

function prepararUsuarioTI(): Promise<void> {
  if (!process.env.INITIAL_TI_PASSWORD) {
    return Promise.resolve();
  }
  if (!preparacao) {
    preparacao = criarUsuarioTIInicial().catch((erro: unknown) => {
      // Não derruba a API: registra o erro e tenta de novo na próxima requisição.
      console.error("Não foi possível criar o usuário de TI inicial:", erro);
      preparacao = null;
    });
  }
  return preparacao;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  await prepararUsuarioTI();
  app(req, res);
}
