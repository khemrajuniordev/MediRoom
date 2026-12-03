import { Request, Response } from "express";
import { RecursoHospitalar } from "../modelos/RecursoHospitalar";
import { MovimentacaoReserva } from "../modelos/MovimentacaoReserva";
import {
  realizarCheckin,
  realizarCheckinHttp,
} from "../controllers/checkinController";
import { pool } from "../config/database";

function criarRespostaMock() {
  const res: Partial<Response> & {
    statusCode?: number;
    body?: unknown;
  } = {};

  res.status = jest.fn((code: number) => {
    res.statusCode = code;
    return res as Response;
  });

  res.json = jest.fn((payload: unknown) => {
    res.body = payload;
    return res as Response;
  });

  return res as Response & { statusCode?: number; body?: unknown };
}

describe("Check-in e Histórico de Reservas (RF 4)", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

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

    expect(resultado.sucesso).toBe(true);
    expect(resultado.recursoDisponivel).toBe(true);
    expect(recurso.disponivel).toBe(true);
    expect(movimentacao.estaAtiva()).toBe(false);
    expect(resultado.dataDevolucao).toEqual(devolucao);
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

    expect(segundoCheckin.sucesso).toBe(false);
    expect(segundoCheckin.mensagem).toMatch(/já foi encerrada/i);
  });

  test("deve retornar 400 quando o ID da reserva for inválido", async () => {
    const req = { params: { id: "abc" } } as unknown as Request;
    const res = criarRespostaMock();

    await realizarCheckinHttp(req, res);

    expect(res.statusCode).toBe(400);
  });

  test("deve retornar 404 quando a reserva não existir no banco", async () => {
    const clientMock = {
      query: jest
        .fn()
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [] }) // SELECT FOR UPDATE
        .mockResolvedValueOnce(undefined), // ROLLBACK
      release: jest.fn(),
    };

    jest
      .spyOn(pool, "connect")
      .mockResolvedValueOnce(clientMock as unknown as never);

    const req = { params: { id: "999" } } as unknown as Request;
    const res = criarRespostaMock();

    await realizarCheckinHttp(req, res);

    expect(res.statusCode).toBe(404);
    expect(clientMock.release).toHaveBeenCalledTimes(1);
  });
});