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
        throw new Error("Tipo de recurso inválido retornado pelo banco.");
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
        return res.status(500).json({ erro: "Não foi possível carregar os recursos." });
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
            erro: "Informe o nome, o patrimônio e o tipo (sala cirúrgica ou equipamento).",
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
                erro: "Já existe um recurso com esse patrimônio.",
            });
        }

        return res.status(500).json({ erro: "Não foi possível cadastrar o recurso." });
    }
}

// Lê o :id da URL; devolve null se não for um inteiro positivo.
function lerId(valor: unknown): number | null {
    const id = Number(valor);
    return Number.isInteger(id) && id > 0 ? id : null;
}

// Confere o código de erro do PostgreSQL (23505 = único repetido, 23503 = chave estrangeira).
function temCodigo(erro: unknown, codigo: string): boolean {
    return typeof erro === "object" && erro !== null && "code" in erro && erro.code === codigo;
}

// PUT /api/recursos/:id
// Body: { "nome": "...", "patrimonio": "...", "tipo": "SALA" | "EQUIPAMENTO" }
export async function editarRecurso(req: Request, res: Response) {
    const id = lerId(req.params.id);
    if (id === null) {
        return res.status(400).json({ erro: "Recurso inválido." });
    }

    const { nome, patrimonio, tipo } = req.body ?? {};
    if (
        typeof nome !== "string" || !nome.trim() ||
        typeof patrimonio !== "string" || !patrimonio.trim() ||
        (tipo !== "SALA" && tipo !== "EQUIPAMENTO")
    ) {
        return res.status(400).json({
            erro: "Informe o nome, o patrimônio e o tipo (sala cirúrgica ou equipamento).",
        });
    }

    try {
        const busca = await pool.query<RecursoRow>(
            "SELECT * FROM recursos_hospitalares WHERE id = $1",
            [id]
        );
        if (busca.rows.length === 0) {
            return res.status(404).json({ erro: "Recurso não encontrado." });
        }

        // A entidade valida e aplica a mudança; o status de uso fica como está.
        const recurso = criarRecurso(busca.rows[0]);
        recurso.atualizarCadastro(nome, patrimonio, tipo);

        const resultado = await pool.query<RecursoRow>(
            `UPDATE recursos_hospitalares SET nome = $1, patrimonio = $2, tipo = $3
             WHERE id = $4 RETURNING *`,
            [recurso.nome, recurso.patrimonio, recurso.tipo, id]
        );
        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: "Recurso não encontrado." });
        }

        return res.json(representarRecurso(criarRecurso(resultado.rows[0])));
    } catch (erro) {
        if (temCodigo(erro, "23505")) {
            return res.status(409).json({ erro: "Já existe um recurso com esse patrimônio." });
        }
        console.error(erro);
        return res.status(500).json({ erro: "Não foi possível salvar as alterações." });
    }
}

const MENSAGEM_COM_HISTORICO =
    "Este recurso tem movimentações no histórico e não pode ser excluído, para manter a rastreabilidade.";

// DELETE /api/recursos/:id
// Só exclui recurso livre e sem histórico: as movimentações antigas continuam rastreáveis.
export async function excluirRecurso(req: Request, res: Response) {
    const id = lerId(req.params.id);
    if (id === null) {
        return res.status(400).json({ erro: "Recurso inválido." });
    }

    let client: PoolClient;
    try {
        client = await pool.connect();
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ erro: "Não foi possível conectar ao banco de dados." });
    }

    try {
        await client.query("BEGIN");

        // FOR UPDATE: nenhuma retirada desse recurso começa enquanto a exclusão é decidida.
        const busca = await client.query<RecursoRow>(
            "SELECT * FROM recursos_hospitalares WHERE id = $1 FOR UPDATE",
            [id]
        );
        if (busca.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ erro: "Recurso não encontrado." });
        }

        // Regra de domínio: recurso em uso não pode ser excluído.
        const recurso = criarRecurso(busca.rows[0]);
        try {
            recurso.garantirQuePodeSerExcluido();
        } catch (erroDominio) {
            await client.query("ROLLBACK");
            const mensagem = erroDominio instanceof Error ? erroDominio.message : "Recurso em uso";
            return res.status(409).json({ erro: mensagem });
        }

        const historico = await client.query<{ total: string }>(
            "SELECT count(*)::text AS total FROM reservas WHERE recurso_id = $1",
            [id]
        );
        if (Number(historico.rows[0].total) > 0) {
            await client.query("ROLLBACK");
            return res.status(409).json({ erro: MENSAGEM_COM_HISTORICO });
        }

        await client.query("DELETE FROM recursos_hospitalares WHERE id = $1", [id]);
        await client.query("COMMIT");
        return res.status(204).end();
    } catch (erro) {
        try {
            await client.query("ROLLBACK");
        } catch (erroRollback) {
            console.error(erroRollback);
        }
        // Rede de segurança: a chave estrangeira de reservas também impede a exclusão.
        if (temCodigo(erro, "23503")) {
            return res.status(409).json({ erro: MENSAGEM_COM_HISTORICO });
        }
        console.error(erro);
        return res.status(500).json({ erro: "Não foi possível excluir o recurso." });
    } finally {
        client.release();
    }
}

// POST /api/reservas/checkout
// Body: { "recurso_id": 1, "responsavel": "Maria", "procedimento": "Cirurgia X" }
export async function checkout(req: Request, res: Response) {
    const { recurso_id, responsavel, procedimento } = req.body;

    // Valida os dados de entrada antes de abrir uma conexao com o banco.
    if (!Number.isInteger(recurso_id) || recurso_id <= 0) {
        return res.status(400).json({ erro: "Escolha um recurso válido." });
    }
    if (typeof responsavel !== "string" || !responsavel.trim()) {
        return res.status(400).json({ erro: "Informe a equipe ou o profissional responsável." });
    }
    if (typeof procedimento !== "string" || !procedimento.trim()) {
        return res.status(400).json({ erro: "Informe o procedimento." });
    }

    let client: PoolClient;
    try {
        client = await pool.connect();
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ erro: "Não foi possível conectar ao banco de dados." });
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
            return res.status(404).json({ erro: "Recurso não encontrado." });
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
                : "Recurso indisponível no momento.";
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
            return res.status(409).json({ erro: "Este recurso já está em uso." });
        }
        return res.status(500).json({ erro: "Não foi possível registrar a retirada." });
    } finally {
        // Devolve a conexao ao pool mesmo quando a operacao falha.
        client.release();
    }
}
