import { createHash, randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import type { QueryResultRow } from "pg";
import { pool } from "../conexao";
import type { Perfil, UsuarioAutenticado } from "../auth/perfil";
import { verificarSenha } from "../auth/senha";

interface UsuarioLoginRow extends QueryResultRow, UsuarioAutenticado {
  senha_hash: string;
}

const EXPIRACAO_SESSAO_MS = 12 * 60 * 60 * 1000;
const HASH_SENHA_INEXISTENTE =
  "scrypt$00000000000000000000000000000000$" + "0".repeat(128);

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

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiraEm = new Date(Date.now() + EXPIRACAO_SESSAO_MS);

    await pool.query("DELETE FROM sessoes WHERE expira_em <= now()");
    await pool.query(
      "INSERT INTO sessoes (token_hash, usuario_id, expira_em) VALUES ($1, $2, $3)",
      [tokenHash, conta.id, expiraEm]
    );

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
