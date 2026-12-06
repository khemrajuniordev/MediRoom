import { Request, Response } from "express";
import { PoolClient, QueryResultRow } from "pg";
import { pool } from "../conexao";
import { MovimentacaoReserva } from "../modelos/MovimentacaoReserva";
import { RecursoHospitalar } from "../modelos/RecursoHospitalar";

interface RecursoRow extends QueryResultRow {
    id: number;
    nome: string;
    patrimonio: string;
    tipo: string;
    disponivel: boolean;
}

interface ReservaRow extends QueryResultRow {
    id: number;
    recurso_id: number;
    responsavel: string;
    procedimento: string;
    data_retirada: Date;
    data_devolucao: Date | null;
}

// Converte a linha do PostgreSQL para a entidade e valida o tipo antes de usa-la.
function criarRecurso(row: RecursoRow): RecursoHospitalar {
    if (row.tipo !== "SALA" && row.tipo !== "EQUIPAMENTO") {
        throw new Error("Tipo de recurso invalido retornado pelo banco.");
    }

    return new RecursoHospitalar(
        row.id,
        row.nome,
        row.patrimonio,
        row.tipo,
        row.disponivel
    );
}

// Serializa explicitamente o getter disponivel junto com os dados do recurso.
function representarRecurso(recurso: RecursoHospitalar) {
    return {
        id: recurso.id,
        nome: recurso.nome,
        patrimonio: recurso.patrimonio,
        tipo: recurso.tipo,
        disponivel: recurso.disponivel,
    };
}

// GET /api/recursos
export async function listarRecursos(_req: Request, res: Response) {
    try {
        // Le os registros, hidrata os modelos e devolve uma resposta JSON.
        const resultado = await pool.query<RecursoRow>(
            "SELECT * FROM recursos_hospitalares ORDER BY id"
        );
        const recursos = resultado.rows.map(criarRecurso);

        return res.json(recursos.map(representarRecurso));
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ erro: "Erro ao listar recursos" });
    }
}

// POST /api/recursos
export async function cadastrarRecurso(req: Request, res: Response) {
    const { nome, patrimonio, tipo } = req.body;

    // Valida o corpo antes de executar qualquer INSERT.
    if (
        typeof nome !== "string" || !nome.trim() ||
        typeof patrimonio !== "string" || !patrimonio.trim() ||
        (tipo !== "SALA" && tipo !== "EQUIPAMENTO")
    ) {
        return res.status(400).json({
            erro: "nome, patrimonio e tipo (SALA ou EQUIPAMENTO) sao obrigatorios",
        });
    }

    try {
        // Parametros $1-$3 mantem os valores separados do SQL.
        const resultado = await pool.query<RecursoRow>(
            `INSERT INTO recursos_hospitalares (nome, patrimonio, tipo)
             VALUES ($1, $2, $3) RETURNING *`,
            [nome.trim(), patrimonio.trim(), tipo]
        );
        const recurso = criarRecurso(resultado.rows[0]);

        return res.status(201).json(representarRecurso(recurso));
    } catch (erro) {
        console.error(erro);
        if (
            typeof erro === "object" && erro !== null &&
            "code" in erro && erro.code === "23505"
        ) {
            return res.status(409).json({
                erro: "Ja existe um recurso com esse patrimonio",
            });
        }

        return res.status(500).json({ erro: "Erro ao criar recurso" });
    }
}

// POST /api/reservas/checkout
// Body: { "recurso_id": 1, "responsavel": "Maria", "procedimento": "Cirurgia X" }
export async function checkout(req: Request, res: Response) {
    const { recurso_id, responsavel, procedimento } = req.body;

    // Valida os dados de entrada antes de abrir uma conexao com o banco.
    if (!Number.isInteger(recurso_id) || recurso_id <= 0) {
        return res.status(400).json({ erro: "recurso_id deve ser um inteiro positivo" });
    }
    if (typeof responsavel !== "string" || !responsavel.trim()) {
        return res.status(400).json({ erro: "responsavel e obrigatorio" });
    }
    if (typeof procedimento !== "string" || !procedimento.trim()) {
        return res.status(400).json({ erro: "procedimento e obrigatorio" });
    }

    let client: PoolClient;
    try {
        client = await pool.connect();
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ erro: "Nao foi possivel conectar ao banco de dados" });
    }

    try {
        // A mesma conexao e mantida durante toda a transacao.
        await client.query("BEGIN");

        // Bloqueia a linha ate COMMIT/ROLLBACK para serializar checkouts do recurso.
        const busca = await client.query<RecursoRow>(
            "SELECT * FROM recursos_hospitalares WHERE id = $1 FOR UPDATE",
            [recurso_id]
        );

        if (busca.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ erro: "Recurso nao encontrado" });
        }

        // Hidrata o modelo com o estado persistido no banco.
        const recurso = criarRecurso(busca.rows[0]);

        // Regra de dominio: o construtor chama recurso.reservar(), que lanca
        // erro se o recurso ja estiver em uso. E aqui que a retirada e barrada.
        // O ID ainda e 0 porque a reserva so ganha ID depois do INSERT.
        let movimentacao: MovimentacaoReserva;
        try {
            movimentacao = new MovimentacaoReserva(
                0,
                recurso,
                responsavel.trim(),
                procedimento.trim()
            );
        } catch (erroDominio) {
            await client.query("ROLLBACK");
            const mensagem = erroDominio instanceof Error
                ? erroDominio.message
                : "Recurso indisponivel no momento";
            return res.status(409).json({ erro: mensagem });
        }

        // Grava a movimentacao aprovada pelo dominio; ainda nao esta confirmada.
        const reserva = await client.query<ReservaRow>(
            `INSERT INTO reservas (recurso_id, responsavel, procedimento, data_retirada)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [recurso_id, movimentacao.responsavel, movimentacao.procedimento, movimentacao.dataRetirada]
        );
        movimentacao.id = reserva.rows[0].id;

        // Persiste o estado definido pela entidade antes de confirmar a reserva.
        await client.query(
            "UPDATE recursos_hospitalares SET disponivel = $1 WHERE id = $2",
            [movimentacao.recurso.disponivel, recurso_id]
        );

        // Confirma INSERT e UPDATE juntos; nenhum deles fica salvo isoladamente.
        await client.query("COMMIT");
        return res.status(201).json({
            ...reserva.rows[0],
            data_retirada: movimentacao.dataRetirada,
        });
    } catch (erro) {
        // Qualquer erro antes do COMMIT desfaz a reserva e a mudanca de status.
        try {
            await client.query("ROLLBACK");
        } catch (erroRollback) {
            console.error(erroRollback);
        }
        console.error(erro);
        if (
            typeof erro === "object" && erro !== null &&
            "code" in erro && erro.code === "23505"
        ) {
            return res.status(409).json({ erro: "O recurso ja possui uma reserva ativa" });
        }
        return res.status(500).json({ erro: "Erro ao realizar check-out" });
    } finally {
        // Devolve a conexao ao pool mesmo quando a operacao falha.
        client.release();
    }
}
