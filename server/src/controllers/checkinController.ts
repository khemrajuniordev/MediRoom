import { Request, Response } from "express";
import { PoolClient, QueryResultRow } from "pg";
import { pool } from "../conexao";
import { MovimentacaoReserva } from "../modelos/MovimentacaoReserva";
import { RecursoHospitalar } from "../modelos/RecursoHospitalar";

export interface ResultadoCheckin {
  sucesso: boolean;
  mensagem: string;
  dataDevolucao: Date | null;
  recursoDisponivel: boolean;
}

interface ReservaComRecursoRow extends QueryResultRow {
  reserva_id: number;
  recurso_id: number;
  responsavel: string;
  procedimento: string;
  data_retirada: Date | string;
  data_devolucao: Date | string | null;
  recurso_nome: string;
  patrimonio: string;
  tipo: "SALA" | "EQUIPAMENTO";
  disponivel: boolean;
}

/**
 * Aplica a regra de domínio em memória para encerrar uma movimentação ativa
 * e liberar o recurso hospitalar associado.
 */
export function realizarCheckin(
  movimentacao: MovimentacaoReserva,
  dataDevolucao: Date = new Date()
): ResultadoCheckin {
  if (!movimentacao.estaAtiva()) {
    return {
      sucesso: false,
      mensagem: "Esta movimentação já foi encerrada.",
      dataDevolucao: movimentacao.dataDevolucao,
      recursoDisponivel: movimentacao.recurso.disponivel,
    };
  }

  try {
    movimentacao.registrarDevolucao(dataDevolucao);

    return {
      sucesso: true,
      mensagem: "Check-in realizado com sucesso. Recurso liberado.",
      dataDevolucao: movimentacao.dataDevolucao,
      recursoDisponivel: movimentacao.recurso.disponivel,
    };
  } catch (erro) {
    const mensagemErro =
      erro instanceof Error ? erro.message : "Erro ao processar o check-in.";

    return {
      sucesso: false,
      mensagem: mensagemErro,
      dataDevolucao: movimentacao.dataDevolucao,
      recursoDisponivel: movimentacao.recurso.disponivel,
    };
  }
}

/**
 * Reconstrói recurso e movimentação ativa sem aplicar `reservar()` duas vezes.
 */
function hidratarMovimentacaoAtiva(row: ReservaComRecursoRow): MovimentacaoReserva {
  if (row.tipo !== "SALA" && row.tipo !== "EQUIPAMENTO") {
    throw new Error("Tipo de recurso inválido retornado pelo banco.");
  }

  // Nasce disponível para que o construtor de MovimentacaoReserva aplique reservar() uma única vez
  const recurso = new RecursoHospitalar(
    row.recurso_id,
    row.recurso_nome,
    row.patrimonio,
    row.tipo,
    true
  );

  return new MovimentacaoReserva(
    row.reserva_id,
    recurso,
    row.responsavel,
    row.procedimento,
    new Date(row.data_retirada)
  );
}

/**
 * Handler HTTP para realizar o check-in de uma reserva ativa no PostgreSQL.
 * Rota: PATCH /api/reservas/:id/checkin
 */
export async function realizarCheckinHttp(
  req: Request,
  res: Response
): Promise<void> {
  const idRaw = req.params.id;
  const reservaId = parseInt(String(idRaw), 10);

  if (
    String(reservaId) !== String(idRaw).trim() ||
    !Number.isInteger(reservaId) ||
    reservaId <= 0
  ) {
    res
      .status(400)
      .json({ erro: "O ID da reserva deve ser um número inteiro positivo." });
    return;
  }

  let client: PoolClient;

  try {
    client = await pool.connect();
  } catch (erro) {
    console.error("Erro ao conectar ao banco de dados no check-in:", erro);
    res
      .status(500)
      .json({ erro: "Não foi possível conectar ao banco de dados." });
    return;
  }

  try {
    await client.query("BEGIN");

    // Bloqueia a reserva e o recurso durante a transação para evitar conflitos
    const consulta = await client.query<ReservaComRecursoRow>(
      `SELECT
         r.id AS reserva_id,
         r.recurso_id,
         r.responsavel,
         r.procedimento,
         r.data_retirada,
         r.data_devolucao,
         rec.nome AS recurso_nome,
         rec.patrimonio,
         rec.tipo,
         rec.disponivel
       FROM reservas r
       INNER JOIN recursos_hospitalares rec ON rec.id = r.recurso_id
       WHERE r.id = $1
       FOR UPDATE OF r, rec`,
      [reservaId]
    );

    if (consulta.rows.length === 0) {
      await client.query("ROLLBACK");
      res.status(404).json({ erro: "Reserva não encontrada." });
      return;
    }

    const linha = consulta.rows[0];

    if (linha.data_devolucao !== null) {
      await client.query("ROLLBACK");
      res
        .status(409)
        .json({ erro: "Esta movimentação já foi encerrada." });
      return;
    }

    const movimentacao = hidratarMovimentacaoAtiva(linha);
    const resultado = realizarCheckin(movimentacao, new Date());

    if (!resultado.sucesso || !resultado.dataDevolucao) {
      await client.query("ROLLBACK");
      res.status(409).json({ erro: resultado.mensagem });
      return;
    }

    // Persiste a devolução e a liberação do recurso na mesma transação
    await client.query(
      "UPDATE reservas SET data_devolucao = $1 WHERE id = $2",
      [resultado.dataDevolucao, reservaId]
    );

    await client.query(
      "UPDATE recursos_hospitalares SET disponivel = $1 WHERE id = $2",
      [resultado.recursoDisponivel, linha.recurso_id]
    );

    await client.query("COMMIT");

    res.status(200).json({
      id: movimentacao.id,
      recursoId: movimentacao.recurso.id,
      recursoNome: movimentacao.recurso.nome,
      patrimonio: movimentacao.recurso.patrimonio,
      responsavel: movimentacao.responsavel,
      procedimento: movimentacao.procedimento,
      dataRetirada: movimentacao.dataRetirada,
      dataDevolucao: resultado.dataDevolucao,
      recursoDisponivel: resultado.recursoDisponivel,
      status: "CONCLUIDA",
      mensagem: resultado.mensagem,
    });
  } catch (erro) {
    try {
      await client.query("ROLLBACK");
    } catch (erroRollback) {
      console.error("Erro ao executar ROLLBACK no check-in:", erroRollback);
    }

    console.error("Erro ao processar check-in HTTP:", erro);
    res
      .status(500)
      .json({ erro: "Erro interno ao realizar o check-in." });
  } finally {
    client.release();
  }
}