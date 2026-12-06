import test from "node:test";
import assert from "node:assert/strict";
import { Request, Response } from "express";
import { checkout } from "../controllers/checkoutController";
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

// Substitui pool.connect por um cliente falso que devolve o recurso informado
// e guarda cada SQL executado, para o teste conferir o que foi gravado.
async function executarCheckoutSimulado(disponivel: boolean) {
  const originalConnect = pool.connect.bind(pool);
  const comandos: string[] = [];
  let liberouConexao = false;

  const clienteSimulado = {
    async query(sql: string, params: unknown[] = []) {
      comandos.push(sql.trim().split(/\s+/)[0]);
      if (sql.includes("FROM recursos_hospitalares")) {
        return {
          rows: [{ id: 4, nome: "Ultrassom Portátil", patrimonio: "EQP-002", tipo: "EQUIPAMENTO", disponivel }],
        };
      }
      if (sql.includes("INSERT INTO reservas")) {
        return {
          rows: [{
            id: 7,
            recurso_id: params[0],
            responsavel: params[1],
            procedimento: params[2],
            data_retirada: params[3],
            data_devolucao: null,
          }],
        };
      }
      return { rows: [] };
    },
    release() {
      liberouConexao = true;
    },
  };

  (pool as unknown as { connect: () => Promise<unknown> }).connect = async () =>
    clienteSimulado;

  try {
    const req = {
      body: { recurso_id: 4, responsavel: "Equipe Cirurgia B", procedimento: "Exame de emergência" },
    } as unknown as Request;
    const res = criarRespostaSimulada() as unknown as Response & RespostaSimulada;

    await checkout(req, res);
    return { res, comandos, liberouConexao };
  } finally {
    pool.connect = originalConnect;
  }
}

test("cenário de conflito: bloqueia retirada de recurso em uso pela regra reservar()", async () => {
  const { res, comandos, liberouConexao } = await executarCheckoutSimulado(false);

  assert.equal(res.statusCode, 409);
  assert.deepEqual(res.body, { erro: "Recurso não está disponível." });
  assert.equal(comandos.includes("INSERT"), false, "não pode gravar reserva");
  assert.equal(comandos.at(-1), "ROLLBACK");
  assert.equal(liberouConexao, true);
});

test("cenário regular: registra retirada e marca o recurso como indisponível", async () => {
  const { res, comandos, liberouConexao } = await executarCheckoutSimulado(true);

  assert.equal(res.statusCode, 201);
  assert.deepEqual(comandos, ["BEGIN", "SELECT", "INSERT", "UPDATE", "COMMIT"]);
  assert.equal((res.body as { id: number }).id, 7);
  assert.equal(liberouConexao, true);
});
