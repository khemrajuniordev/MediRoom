import { Request, Response } from "express";
import { QueryResultRow } from "pg";
import { pool } from "../conexao";

export interface ItemHistoricoReserva {
  id: number;
  recursoId: number;
  recursoNome: string;
  patrimonio: string;
  tipo: "SALA" | "EQUIPAMENTO";
  responsavel: string;
  procedimento: string;
  dataRetirada: Date | string;
  dataDevolucao: Date | string | null;
  status: "ATIVA" | "CONCLUIDA";
}

interface HistoricoRow extends QueryResultRow {
  id: number;
  recurso_id: number;
  recurso_nome: string;
  patrimonio: string;
  tipo: "SALA" | "EQUIPAMENTO";
  responsavel: string;
  procedimento: string;
  data_retirada: Date | string;
  data_devolucao: Date | string | null;
}

type FiltroStatus = "todas" | "ativa" | "concluida";

const FILTROS_VALIDOS: readonly FiltroStatus[] = [
  "todas",
  "ativa",
  "concluida",
];

/**
 * Consulta o histórico de reservas com dados do recurso hospitalar associado
 * e aplica filtro opcional por status diretamente na consulta SQL.
 * Rota: GET /api/reservas?status=todas|ativa|concluida
 */
export async function listarReservas(
  req: Request,
  res: Response
): Promise<void> {
  const statusInformado =
    typeof req.query.status === "string"
      ? req.query.status.trim().toLowerCase()
      : "todas";

  if (!FILTROS_VALIDOS.includes(statusInformado as FiltroStatus)) {
    res.status(400).json({
      erro: 'Parâmetro "status" inválido. Utilize "todas", "ativa" ou "concluida".',
    });
    return;
  }

  const filtroStatus = statusInformado as FiltroStatus;

  // Filtra no banco para evitar carregar registros desnecessários em memória
  let clausulaWhere = "";
  if (filtroStatus === "ativa") {
    clausulaWhere = "WHERE r.data_devolucao IS NULL";
  } else if (filtroStatus === "concluida") {
    clausulaWhere = "WHERE r.data_devolucao IS NOT NULL";
  }

  try {
    const resultado = await pool.query<HistoricoRow>(
      `SELECT
         r.id,
         r.recurso_id,
         rec.nome AS recurso_nome,
         rec.patrimonio,
         rec.tipo,
         r.responsavel,
         r.procedimento,
         r.data_retirada,
         r.data_devolucao
       FROM reservas r
       INNER JOIN recursos_hospitalares rec ON rec.id = r.recurso_id
       ${clausulaWhere}
       ORDER BY r.data_retirada DESC, r.id DESC`
    );

    const historico: ItemHistoricoReserva[] = resultado.rows.map(
      (row: HistoricoRow) => ({
        id: row.id,
        recursoId: row.recurso_id,
        recursoNome: row.recurso_nome,
        patrimonio: row.patrimonio,
        tipo: row.tipo,
        responsavel: row.responsavel,
        procedimento: row.procedimento,
        dataRetirada: row.data_retirada,
        dataDevolucao: row.data_devolucao,
        status: row.data_devolucao === null ? "ATIVA" : "CONCLUIDA",
      })
    );

    res.status(200).json(historico);
  } catch (erro) {
    console.error("Erro ao listar histórico de reservas:", erro);
    res
      .status(500)
      .json({ erro: "Erro interno ao buscar o histórico de reservas." });
  }
}