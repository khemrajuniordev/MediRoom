import { createHash, randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import type { PoolClient, QueryResultRow } from "pg";
import { pool } from "../conexao";
import type { Perfil, UsuarioAutenticado } from "../auth/perfil";
import { gerarHashSenha, verificarSenha } from "../auth/senha";
import { emailValido } from "./usuariosController";

interface UsuarioLoginRow extends QueryResultRow, UsuarioAutenticado {
  senha_hash: string;
}

const EXPIRACAO_SESSAO_MS = 12 * 60 * 60 * 1000;
const HASH_SENHA_INEXISTENTE =
  "scrypt$00000000000000000000000000000000$" + "0".repeat(128);

// Abre uma sessão de 12 horas e devolve o token (no banco fica só o hash dele).
async function criarSessao(
  banco: Pick<PoolClient, "query">,
  usuarioId: string
): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiraEm = new Date(Date.now() + EXPIRACAO_SESSAO_MS);

  await banco.query("DELETE FROM sessoes WHERE expira_em <= now()");
  await banco.query(
    "INSERT INTO sessoes (token_hash, usuario_id, expira_em) VALUES ($1, $2, $3)",
    [tokenHash, usuarioId, expiraEm]
  );
  return token;
}

// GET /api/auth/primeiro-acesso
// Diz se o sistema ainda não tem nenhum usuário (a tela de login mostra o primeiro acesso).
export async function statusPrimeiroAcesso(_req: Request, res: Response): Promise<void> {
  try {
    const resultado = await pool.query<{ existe: boolean }>(
      "SELECT EXISTS (SELECT 1 FROM usuarios) AS existe"
    );
    res.status(200).json({ disponivel: !resultado.rows[0].existe });
  } catch (erro) {
    console.error("Erro ao verificar o primeiro acesso:", erro);
    res.status(500).json({ erro: "Não foi possível verificar o primeiro acesso." });
  }
}

// POST /api/auth/primeiro-acesso
// Body: { "nome": "...", "email": "...", "senha": "..." }
// Cria o primeiro usuário de TI e já abre a sessão. Só funciona enquanto não existir
// nenhum usuário: depois disso, perfis novos são cadastrados pela TI.
export async function primeiroAcesso(req: Request, res: Response): Promise<void> {
  const nome = typeof req.body?.nome === "string" ? req.body.nome.trim() : "";
  const email =
    typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const senha = typeof req.body?.senha === "string" ? req.body.senha : "";

  if (nome.length < 3 || nome.length > 120) {
    res.status(400).json({ erro: "O nome deve ter entre 3 e 120 caracteres." });
    return;
  }
  if (!emailValido(email) || email.length > 254) {
    res.status(400).json({ erro: "Informe um e-mail válido." });
    return;
  }
  if (senha.length < 8) {
    res.status(400).json({ erro: "A senha deve ter pelo menos 8 caracteres." });
    return;
  }

  // O hash é lento de propósito: é calculado antes de travar a tabela.
  const senhaHash = await gerarHashSenha(senha);

  let client: PoolClient;
  try {
    client = await pool.connect();
  } catch (erro) {
    console.error("Erro ao conectar para o primeiro acesso:", erro);
    res.status(500).json({ erro: "Não foi possível conectar ao banco de dados." });
    return;
  }

  try {
    await client.query("BEGIN");
    // Trava a tabela: dois primeiros acessos ao mesmo tempo não criam dois administradores.
    await client.query("LOCK TABLE usuarios IN SHARE ROW EXCLUSIVE MODE");

    const existentes = await client.query<{ existe: boolean }>(
      "SELECT EXISTS (SELECT 1 FROM usuarios) AS existe"
    );
    if (existentes.rows[0].existe) {
      await client.query("ROLLBACK");
      res.status(409).json({
        erro: "O primeiro acesso já foi feito. Entre com seu e-mail e senha ou peça um perfil à equipe de TI.",
      });
      return;
    }

    const criado = await client.query<UsuarioAutenticado>(
      `INSERT INTO usuarios (nome, email, perfil, senha_hash)
       VALUES ($1, $2, 'TI', $3)
       RETURNING id::text, nome, email, perfil`,
      [nome, email, senhaHash]
    );
    const usuario = criado.rows[0];
    const token = await criarSessao(client, usuario.id);

    await client.query("COMMIT");
    res.status(201).json({ token, usuario });
  } catch (erro) {
    try {
      await client.query("ROLLBACK");
    } catch (erroRollback) {
      console.error(erroRollback);
    }
    console.error("Erro no primeiro acesso:", erro);
    res.status(500).json({ erro: "Não foi possível criar o primeiro usuário." });
  } finally {
    client.release();
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  const email =
    typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const senha = typeof req.body.senha === "string" ? req.body.senha : "";

  if (!email || !senha) {
    res.status(400).json({ erro: "E-mail e senha são obrigatórios." });
    return;
  }

  try {
    const resultado = await pool.query<UsuarioLoginRow>(
      `SELECT id::text, nome, email, perfil, senha_hash
       FROM usuarios
       WHERE email = $1`,
      [email]
    );
    const conta = resultado.rows[0];
    const senhaValida = await verificarSenha(
      senha,
      conta?.senha_hash || HASH_SENHA_INEXISTENTE
    );

    if (!conta || !senhaValida) {
      res.status(401).json({ erro: "E-mail ou senha inválidos." });
      return;
    }

    const token = await criarSessao(pool, conta.id);

    const usuario: UsuarioAutenticado = {
      id: conta.id,
      nome: conta.nome,
      email: conta.email,
      perfil: conta.perfil,
    };
    res.status(200).json({ token, usuario });
  } catch (erro) {
    console.error("Erro ao fazer login:", erro);
    res.status(500).json({ erro: "Não foi possível iniciar a sessão." });
  }
}

export function sessaoAtual(req: Request, res: Response): void {
  if (!req.usuarioAutenticado) {
    res.status(401).json({ erro: "Autenticação necessária." });
    return;
  }
  res.status(200).json(req.usuarioAutenticado);
}

export async function logout(req: Request, res: Response): Promise<void> {
  if (!req.tokenSessaoHash) {
    res.status(401).json({ erro: "Autenticação necessária." });
    return;
  }

  try {
    await pool.query("DELETE FROM sessoes WHERE token_hash = $1", [req.tokenSessaoHash]);
    res.status(204).end();
  } catch (erro) {
    console.error("Erro ao encerrar sessão:", erro);
    res.status(500).json({ erro: "Não foi possível encerrar a sessão." });
  }
}
