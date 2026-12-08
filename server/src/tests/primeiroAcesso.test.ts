import test from "node:test";
import assert from "node:assert/strict";
import { Request, Response } from "express";
import { primeiroAcesso, statusPrimeiroAcesso } from "../controllers/authController";
import { verificarSenha } from "../auth/senha";
import { pool } from "../conexao";

interface RespostaSimulada {
  statusCode?: number;
  body?: unknown;
  status: (code: number) => RespostaSimulada;
  json: (payload: unknown) => RespostaSimulada;
}

function criarRespostaSimulada(): RespostaSimulada {
  return {
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
}

const DADOS = { nome: "Equipe de TI", email: " TI@Hospital.com ", senha: "senha-segura-123" };

// Cliente falso: "jaExiste" diz se a tabela de usuários já tem alguém.
async function primeiroAcessoSimulado(body: unknown, jaExiste: boolean) {
  const originalConnect = pool.connect.bind(pool);
  const comandos: string[] = [];
  const parametros: unknown[][] = [];
  let liberou = false;

  const cliente = {
    async query(sql: string, params: unknown[] = []) {
      comandos.push(sql.trim().split(/\s+/).slice(0, 2).join(" "));
      parametros.push(params);
      if (sql.includes("EXISTS")) return { rows: [{ existe: jaExiste }] };
      if (sql.includes("INSERT INTO usuarios")) {
        return { rows: [{ id: "1", nome: params[0], email: params[1], perfil: "TI" }] };
      }
      return { rows: [] };
    },
    release() {
      liberou = true;
    },
  };
  (pool as unknown as { connect: () => Promise<unknown> }).connect = async () => cliente;

  try {
    const res = criarRespostaSimulada();
    await primeiroAcesso({ body } as Request, res as unknown as Response);
    return { res, comandos, parametros, liberou };
  } finally {
    pool.connect = originalConnect;
  }
}

test("primeiro acesso: cria o usuário de TI, com senha em hash, e já abre a sessão", async () => {
  const { res, comandos, parametros, liberou } = await primeiroAcessoSimulado(DADOS, false);

  assert.equal(res.statusCode, 201);
  const corpo = res.body as { token: string; usuario: { email: string; perfil: string } };
  assert.match(corpo.token, /^[a-f0-9]{64}$/);
  assert.deepEqual(corpo.usuario, { id: "1", nome: "Equipe de TI", email: "ti@hospital.com", perfil: "TI" });
  assert.deepEqual(comandos, [
    "BEGIN", "LOCK TABLE", "SELECT EXISTS", "INSERT INTO", "DELETE FROM", "INSERT INTO", "COMMIT",
  ]);

  const insertUsuario = parametros[3];
  assert.notEqual(insertUsuario[2], DADOS.senha, "a senha não pode ser gravada em texto puro");
  assert.equal(await verificarSenha(DADOS.senha, String(insertUsuario[2])), true);
  assert.equal(liberou, true);
});

test("primeiro acesso: recusado com 409 quando já existe usuário", async () => {
  const { res, comandos, liberou } = await primeiroAcessoSimulado(DADOS, true);

  assert.equal(res.statusCode, 409);
  assert.ok(!comandos.some((c) => c.startsWith("INSERT")), "não pode criar usuário");
  assert.equal(comandos.at(-1), "ROLLBACK");
  assert.equal(liberou, true);
});

test("primeiro acesso: dados inválidos são recusados antes de ir ao banco", async () => {
  const curta = await primeiroAcessoSimulado({ ...DADOS, senha: "1234567" }, false);
  const semEmail = await primeiroAcessoSimulado({ ...DADOS, email: "sem-arroba" }, false);

  assert.equal(curta.res.statusCode, 400);
  assert.equal(semEmail.res.statusCode, 400);
  assert.equal(curta.comandos.length + semEmail.comandos.length, 0);
});

test("primeiro acesso: o status diz se ainda não há usuários", async () => {
  const originalQuery = pool.query.bind(pool);
  try {
    for (const existe of [false, true]) {
      (pool as unknown as { query: unknown }).query = async () => ({ rows: [{ existe }] });
      const res = criarRespostaSimulada();
      await statusPrimeiroAcesso({} as Request, res as unknown as Response);
      assert.deepEqual(res.body, { disponivel: !existe });
    }
  } finally {
    pool.query = originalQuery;
  }
});
