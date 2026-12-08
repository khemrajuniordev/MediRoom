import type { Request, Response } from "express";
import type { QueryResultRow } from "pg";
import { perfilValido, type UsuarioAutenticado } from "../auth/perfil";
import { gerarHashSenha } from "../auth/senha";
import { pool } from "../conexao";

interface UsuarioCriadoRow extends QueryResultRow, UsuarioAutenticado {}

export function emailValido(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function criarUsuario(req: Request, res: Response): Promise<void> {
  const nome = typeof req.body.nome === "string" ? req.body.nome.trim() : "";
  const email =
    typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const senha = typeof req.body.senha === "string" ? req.body.senha : "";
  const perfil = req.body.perfil;

  if (nome.length < 3 || nome.length > 120) {
    res.status(400).json({ erro: "O nome deve ter entre 3 e 120 caracteres." });
    return;
  }
  if (!emailValido(email) || email.length > 254) {
    res.status(400).json({ erro: "Informe um e-mail válido." });
    return;
  }
  if (!perfilValido(perfil)) {
    res.status(400).json({ erro: "Selecione um perfil válido." });
    return;
  }
  if (senha.length < 8) {
    res.status(400).json({ erro: "A senha deve ter pelo menos 8 caracteres." });
    return;
  }

  try {
    const senhaHash = await gerarHashSenha(senha);
    const resultado = await pool.query<UsuarioCriadoRow>(
      `INSERT INTO usuarios (nome, email, perfil, senha_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id::text, nome, email, perfil`,
      [nome, email, perfil, senhaHash]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    if (
      typeof erro === "object" &&
      erro !== null &&
      "code" in erro &&
      erro.code === "23505"
    ) {
      res.status(409).json({ erro: "Já existe uma conta com este e-mail." });
      return;
    }

    console.error("Erro ao cadastrar usuário:", erro);
    res.status(500).json({ erro: "Não foi possível cadastrar o perfil." });
  }
}
