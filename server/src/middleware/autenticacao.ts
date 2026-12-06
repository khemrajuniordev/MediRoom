import { createHash } from "node:crypto";
import type { RequestHandler } from "express";
import type { QueryResultRow } from "pg";
import { pool } from "../conexao";
import type { Perfil, UsuarioAutenticado } from "../auth/perfil";

interface UsuarioSessaoRow extends QueryResultRow {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
}

declare global {
  namespace Express {
    interface Request {
      usuarioAutenticado?: UsuarioAutenticado;
      tokenSessaoHash?: string;
    }
  }
}

export const autenticar: RequestHandler = async function (req, res, next) {
  const cabecalho = req.get("authorization") || "";
  const correspondencia = /^Bearer ([a-f0-9]{64})$/i.exec(cabecalho);

  if (!correspondencia) {
    res.status(401).json({ erro: "Autenticação necessária." });
    return;
  }

  const tokenHash = createHash("sha256").update(correspondencia[1]).digest("hex");

  try {
    const resultado = await pool.query<UsuarioSessaoRow>(
      `SELECT u.id::text, u.nome, u.email, u.perfil
       FROM sessoes s
       INNER JOIN usuarios u ON u.id = s.usuario_id
       WHERE s.token_hash = $1 AND s.expira_em > now()`,
      [tokenHash]
    );

    if (resultado.rows.length === 0) {
      res.status(401).json({ erro: "Sessão inválida ou expirada." });
      return;
    }

    req.usuarioAutenticado = resultado.rows[0];
    req.tokenSessaoHash = tokenHash;
    next();
  } catch (erro) {
    console.error("Erro ao validar a sessão:", erro);
    res.status(500).json({ erro: "Não foi possível validar a sessão." });
  }
};

export const exigirTI: RequestHandler = function (req, res, next) {
  if (req.usuarioAutenticado?.perfil !== "TI") {
    res.status(403).json({ erro: "Somente usuários de TI podem cadastrar perfis." });
    return;
  }
  next();
};
