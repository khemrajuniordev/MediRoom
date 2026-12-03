import test from "node:test";
import assert from "node:assert/strict";
import { Request, Response } from "express";
import { RecursoHospitalar } from "../modelos/RecursoHospitalar";
import { MovimentacaoReserva } from "../modelos/MovimentacaoReserva";
import {
  realizarCheckin,
  realizarCheckinHttp,
} from "../controllers/checkinController";
import { pool } from "../conexao";

interface RespostaSimulada {
  statusCode?: number;
  body?: unknown;
  status: (code: number) => RespostaSimulada;
  json: (payload: unknown) => RespostaSimulada;
}

function criarRespostaSimulada(): RespostaSimulada {
  const res: RespostaSimulada = {
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test("deve encerrar movimentação ativa e liberar o recurso no domínio", () => {
  const recurso = new RecursoHospitalar(
    1,
    "Desfibrilador A",
    "EQP-001",
    "EQUIPAMENTO"
  );
  const retirada = new Date("2026-12-02T10:00:00.000Z");
  const devolucao = new Date("2026-12-02T12:00:00.000Z");
  const movimentacao = new MovimentacaoReserva(
    10,
    recurso,
    "Equipe de Enfermagem",
    "Emergência",
    retirada
  );

  const resultado = realizarCheckin(movimentacao, devolucao);

  assert.equal(resultado.sucesso, true);
  assert.equal(resultado.recursoDisponivel, true);
  assert.equal(recurso.disponivel, true);
  assert.equal(movimentacao.estaAtiva(), false);
  assert.deepEqual(resultado.dataDevolucao, devolucao);
});

test("não deve permitir check-in duplicado em movimentação já encerrada", () => {
  const recurso = new RecursoHospitalar(
    1,
    "Sala Cirúrgica 02",
    "SL-002",
    "SALA"
  );
  const retirada = new Date("2026-12-02T08:00:00.000Z");
  const movimentacao = new MovimentacaoReserva(
    11,
    recurso,
    "Dr. Carlos",
    "Cirurgia",
    retirada
  );

  realizarCheckin(movimentacao, new Date("2026-12-02T09:30:00.000Z"));
  const segundoCheckin = realizarCheckin(
    movimentacao,
    new Date("2026-12-02T10:00:00.000Z")
  );

  assert.equal(segundoCheckin.sucesso, false);
  assert.match(segundoCheckin.mensagem, /já foi encerrada/i);
});

test("deve retornar 400 quando o ID da reserva for inválido", async () => {
  const req = { params: { id: "abc" } } as unknown as Request;
  const res = criarRespostaSimulada() as unknown as Response &
    RespostaSimulada;

  await realizarCheckinHttp(req, res);

  assert.equal(res.statusCode, 400);
});

test("deve retornar 404 quando a reserva não existir no banco", async () => {
  const originalConnect = pool.connect.bind(pool);
  let liberouConexao = false;

  const clienteSimulado = {
    async query(sql: string) {
      if (sql === "SELECT" || sql.startsWith("SELECT")) {
        return { rows: [] };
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
    const req = { params: { id: "999" } } as unknown as Request;
    const res = criarRespostaSimulada() as unknown as Response &
      RespostaSimulada;

    await realizarCheckinHttp(req, res);

    assert.equal(res.statusCode, 404);
    assert.equal(liberouConexao, true);
  } finally {
    pool.connect = originalConnect;
  }
});