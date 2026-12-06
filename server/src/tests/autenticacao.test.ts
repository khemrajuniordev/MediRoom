import assert from "node:assert/strict";
import test from "node:test";
import type { Request, Response } from "express";
import { verificarSenha, gerarHashSenha } from "../auth/senha";
import type { Perfil } from "../auth/perfil";
import { exigirTI } from "../middleware/autenticacao";

test("hash de senha verifica apenas a senha original", async () => {
  const hash = await gerarHashSenha("senha-segura-123");

  assert.notEqual(hash, "senha-segura-123");
  assert.equal(await verificarSenha("senha-segura-123", hash), true);
  assert.equal(await verificarSenha("senha-incorreta", hash), false);
  assert.equal(await verificarSenha("senha-segura-123", "hash-invalido"), false);
});

test("somente o perfil TI pode cadastrar usuários", () => {
  function verificarPermissao(perfil: Perfil): { status?: number; avancou: boolean } {
    const resultado: { status?: number; avancou: boolean } = { avancou: false };
    const req = {
      usuarioAutenticado: {
        id: "1",
        nome: "Teste",
        email: "teste@mediroom.local",
        perfil,
      },
    } as Request;
    const res = {
      status(codigo: number) {
        resultado.status = codigo;
        return this;
      },
      json() {
        return this;
      },
    } as unknown as Response;

    exigirTI(req, res, function () {
      resultado.avancou = true;
    });

    return resultado;
  }

  assert.deepEqual(verificarPermissao("TI"), { avancou: true });
  assert.deepEqual(verificarPermissao("MEDICO"), { status: 403, avancou: false });
  assert.deepEqual(verificarPermissao("ENFERMEIRA"), { status: 403, avancou: false });
});
