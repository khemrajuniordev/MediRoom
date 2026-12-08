import test from "node:test";
import assert from "node:assert/strict";
import { Request, Response } from "express";
import { editarRecurso, excluirRecurso } from "../controllers/checkoutController";
import { pool } from "../conexao";

interface RespostaSimulada {
  statusCode?: number;
  body?: unknown;
  encerrada?: boolean;
  status: (code: number) => RespostaSimulada;
  json: (payload: unknown) => RespostaSimulada;
  end: () => RespostaSimulada;
}

function criarRespostaSimulada(): RespostaSimulada {
  return {
    statusCode: 200,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
    end() {
      this.encerrada = true;
      return this;
    },
  };
}

const DESFIBRILADOR = { id: 1, nome: "Desfibrilador A", patrimonio: "EQP-001", tipo: "EQUIPAMENTO", disponivel: true };

function requisicao(id: string, body: unknown = {}): Request {
  return { params: { id }, body } as unknown as Request;
}

// ---------- Edição (PUT /api/recursos/:id) ----------

// Troca pool.query por uma versão falsa e guarda cada SQL com seus parâmetros.
async function editarSimulado(
  id: string,
  body: unknown,
  responder: (sql: string, params: unknown[]) => unknown
) {
  const originalQuery = pool.query.bind(pool);
  const chamadas: { sql: string; params: unknown[] }[] = [];
  (pool as unknown as { query: unknown }).query = async (sql: string, params: unknown[] = []) => {
    chamadas.push({ sql, params });
    return responder(sql, params);
  };
  try {
    const res = criarRespostaSimulada();
    await editarRecurso(requisicao(id, body), res as unknown as Response);
    return { res, chamadas };
  } finally {
    pool.query = originalQuery;
  }
}

test("edição: atualiza nome, patrimônio e tipo sem mexer no status", async () => {
  const { res, chamadas } = await editarSimulado(
    "1",
    { nome: "  Desfibrilador Bifásico ", patrimonio: " EQP-010 ", tipo: "EQUIPAMENTO" },
    (sql, params) => {
      if (sql.startsWith("SELECT")) return { rows: [DESFIBRILADOR] };
      return { rows: [{ ...DESFIBRILADOR, nome: params[0], patrimonio: params[1], tipo: params[2] }] };
    }
  );

  assert.equal(res.statusCode, 200);
  const update = chamadas.find((c) => c.sql.trim().startsWith("UPDATE"));
  assert.ok(update, "deveria executar o UPDATE");
  assert.deepEqual(update.params, ["Desfibrilador Bifásico", "EQP-010", "EQUIPAMENTO", 1]);
  assert.ok(!update.sql.includes("disponivel"), "a edição não pode alterar o status de uso");
  assert.deepEqual(res.body, {
    id: 1, nome: "Desfibrilador Bifásico", patrimonio: "EQP-010", tipo: "EQUIPAMENTO", disponivel: true,
  });
});

test("edição: patrimônio repetido é recusado com 409", async () => {
  const { res } = await editarSimulado(
    "1",
    { nome: "Desfibrilador A", patrimonio: "EQP-002", tipo: "EQUIPAMENTO" },
    (sql) => {
      if (sql.startsWith("SELECT")) return { rows: [DESFIBRILADOR] };
      throw Object.assign(new Error("duplicate key"), { code: "23505" });
    }
  );

  assert.equal(res.statusCode, 409);
  assert.deepEqual(res.body, { erro: "Já existe um recurso com esse patrimônio." });
});

test("edição: recurso inexistente responde 404", async () => {
  const { res, chamadas } = await editarSimulado(
    "99",
    { nome: "X", patrimonio: "Y", tipo: "SALA" },
    () => ({ rows: [] })
  );

  assert.equal(res.statusCode, 404);
  assert.equal(chamadas.filter((c) => c.sql.trim().startsWith("UPDATE")).length, 0);
});

test("edição: dados inválidos são recusados antes de ir ao banco", async () => {
  const { res, chamadas } = await editarSimulado(
    "1",
    { nome: " ", patrimonio: "EQP-001", tipo: "CADEIRA" },
    () => ({ rows: [] })
  );

  assert.equal(res.statusCode, 400);
  assert.equal(chamadas.length, 0);
});

// ---------- Exclusão (DELETE /api/recursos/:id) ----------

// Troca pool.connect por um cliente falso; o recurso e o total de reservas vêm dos parâmetros.
async function excluirSimulado(id: string, recurso: typeof DESFIBRILADOR | null, totalReservas: number) {
  const originalConnect = pool.connect.bind(pool);
  const comandos: string[] = [];
  let liberouConexao = false;

  const clienteSimulado = {
    async query(sql: string) {
      comandos.push(sql.trim().split(/\s+/)[0]);
      if (sql.includes("FROM recursos_hospitalares")) return { rows: recurso ? [recurso] : [] };
      if (sql.includes("FROM reservas")) return { rows: [{ total: String(totalReservas) }] };
      return { rows: [] };
    },
    release() {
      liberouConexao = true;
    },
  };
  (pool as unknown as { connect: () => Promise<unknown> }).connect = async () => clienteSimulado;

  try {
    const res = criarRespostaSimulada();
    await excluirRecurso(requisicao(id), res as unknown as Response);
    return { res, comandos, liberouConexao };
  } finally {
    pool.connect = originalConnect;
  }
}

test("exclusão: recurso livre e sem histórico é excluído", async () => {
  const { res, comandos, liberouConexao } = await excluirSimulado("1", DESFIBRILADOR, 0);

  assert.equal(res.statusCode, 204);
  assert.equal(res.encerrada, true);
  assert.deepEqual(comandos, ["BEGIN", "SELECT", "SELECT", "DELETE", "COMMIT"]);
  assert.equal(liberouConexao, true);
});

test("exclusão: recurso em uso é bloqueado pela regra do domínio", async () => {
  const { res, comandos, liberouConexao } = await excluirSimulado(
    "1", { ...DESFIBRILADOR, disponivel: false }, 1
  );

  assert.equal(res.statusCode, 409);
  assert.deepEqual(res.body, { erro: "Recurso em uso não pode ser excluído. Registre a devolução primeiro." });
  assert.ok(!comandos.includes("DELETE"), "não pode executar DELETE");
  assert.equal(comandos.at(-1), "ROLLBACK");
  assert.equal(liberouConexao, true);
});

test("exclusão: recurso com histórico é mantido para rastreabilidade", async () => {
  const { res, comandos } = await excluirSimulado("1", DESFIBRILADOR, 3);

  assert.equal(res.statusCode, 409);
  assert.match(String((res.body as { erro: string }).erro), /histórico/);
  assert.ok(!comandos.includes("DELETE"), "não pode executar DELETE");
  assert.equal(comandos.at(-1), "ROLLBACK");
});

test("exclusão: recurso inexistente responde 404", async () => {
  const { res, comandos } = await excluirSimulado("99", null, 0);

  assert.equal(res.statusCode, 404);
  assert.ok(!comandos.includes("DELETE"));
});

test("exclusão: id inválido responde 400 sem abrir conexão", async () => {
  const { res, comandos } = await excluirSimulado("abc", DESFIBRILADOR, 0);

  assert.equal(res.statusCode, 400);
  assert.equal(comandos.length, 0);
});
