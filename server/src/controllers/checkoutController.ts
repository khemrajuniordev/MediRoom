import { Request, Response } from "express";
import { PoolClient, QueryResultRow } from "pg";
import { pool } from "../config/database";
import { RecursoHospitalar } from "../modelos/RecursoHospitalar";

interface RecursoRow extends QueryResultRow {
    id: number;
    nome: string;
    patrimonio: string;
    tipo: string;
    disponivel: boolean;
}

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
        await client.query("BEGIN");

        const busca = await client.query<RecursoRow>(
            "SELECT * FROM recursos_hospitalares WHERE id = $1 FOR UPDATE",
            [recurso_id]
        );

        if (busca.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ erro: "Recurso nao encontrado" });
        }

        const recurso = criarRecurso(busca.rows[0]);
        if (!recurso.disponivel) {
            await client.query("ROLLBACK");
            return res.status(409).json({ erro: "Recurso indisponivel no momento" });
        }

        const reserva = await client.query(
            `INSERT INTO reservas (recurso_id, responsavel, procedimento)
             VALUES ($1, $2, $3) RETURNING *`,
            [recurso_id, responsavel.trim(), procedimento.trim()]
        );

        await client.query(
            "UPDATE recursos_hospitalares SET disponivel = false WHERE id = $1",
            [recurso_id]
        );

        await client.query("COMMIT");
        return res.status(201).json(reserva.rows[0]);
    } catch (erro) {
        try {
            await client.query("ROLLBACK");
        } catch (erroRollback) {
            console.error(erroRollback);
        }
        console.error(erro);
        return res.status(500).json({ erro: "Erro ao realizar check-out" });
    } finally {
        client.release();
    }
}
