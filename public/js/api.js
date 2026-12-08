"use strict";
// =========================================
// MediRoom - comunicação com a API (fetch)
// =========================================
const API_URL = "/api";
const CHAVE_TOKEN = "mediroom_token";
function requisicaoAutenticada(caminho, opcoes = {}) {
    const headers = new Headers(opcoes.headers);
    const token = sessionStorage.getItem(CHAVE_TOKEN);
    if (token) {
        headers.set("Authorization", "Bearer " + token);
    }
    return fetch(API_URL + caminho, { ...opcoes, headers: headers });
}
// Lê a mensagem de erro que o backend manda ({ erro: "..." })
async function lerErro(resposta) {
    try {
        const corpo = await resposta.json();
        return corpo.erro || "Erro desconhecido";
    }
    catch {
        return "Erro " + resposta.status;
    }
}
async function fazerLogin(email, senha) {
    const resposta = await fetch(API_URL + "/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, senha: senha }),
    });
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    const dados = await resposta.json();
    sessionStorage.setItem(CHAVE_TOKEN, dados.token);
    return dados.usuario;
}
// GET /api/auth/primeiro-acesso: true enquanto o sistema não tem nenhum usuário
async function primeiroAcessoDisponivel() {
    const resposta = await fetch(API_URL + "/auth/primeiro-acesso");
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    const dados = await resposta.json();
    return dados.disponivel;
}
// POST /api/auth/primeiro-acesso: cria o primeiro usuário de TI e já entra
async function criarPrimeiroAcesso(nome, email, senha) {
    const resposta = await fetch(API_URL + "/auth/primeiro-acesso", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: nome, email: email, senha: senha }),
    });
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    const dados = await resposta.json();
    sessionStorage.setItem(CHAVE_TOKEN, dados.token);
    return dados.usuario;
}
async function buscarUsuarioAtual() {
    if (!sessionStorage.getItem(CHAVE_TOKEN)) {
        return null;
    }
    const resposta = await requisicaoAutenticada("/auth/me");
    if (resposta.status === 401) {
        sessionStorage.removeItem(CHAVE_TOKEN);
        return null;
    }
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    return await resposta.json();
}
async function cadastrarUsuario(nome, email, perfil, senha) {
    const resposta = await requisicaoAutenticada("/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            nome: nome,
            email: email,
            perfil: perfil,
            senha: senha,
        }),
    });
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    return await resposta.json();
}
async function fazerLogout() {
    if (!sessionStorage.getItem(CHAVE_TOKEN)) {
        return;
    }
    try {
        const resposta = await requisicaoAutenticada("/auth/logout", {
            method: "POST",
        });
        if (!resposta.ok) {
            throw new Error(await lerErro(resposta));
        }
    }
    finally {
        sessionStorage.removeItem(CHAVE_TOKEN);
    }
}
// GET /api/recursos
async function buscarRecursos() {
    const resposta = await requisicaoAutenticada("/recursos");
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    return await resposta.json();
}
// POST /api/recursos (RF01)
async function cadastrarRecurso(nome, patrimonio, tipo) {
    const resposta = await requisicaoAutenticada("/recursos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: nome, patrimonio: patrimonio, tipo: tipo }),
    });
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    return await resposta.json();
}
// PUT /api/recursos/:id (editar o cadastro)
async function editarRecurso(id, nome, patrimonio, tipo) {
    const resposta = await requisicaoAutenticada("/recursos/" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: nome, patrimonio: patrimonio, tipo: tipo }),
    });
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    return await resposta.json();
}
// DELETE /api/recursos/:id (responde 204, sem corpo)
async function excluirRecurso(id) {
    const resposta = await requisicaoAutenticada("/recursos/" + id, {
        method: "DELETE",
    });
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
}
// POST /api/reservas/checkout (RF02)
// Devolve a resposta inteira para o main.ts conseguir ver se foi 409 (conflito)
async function fazerCheckout(recursoId, responsavel, procedimento) {
    const resposta = await requisicaoAutenticada("/reservas/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            recurso_id: recursoId,
            responsavel: responsavel,
            procedimento: procedimento,
        }),
    });
    return resposta;
}
// PATCH /api/reservas/:id/checkin (RF03)
async function fazerCheckin(reservaId) {
    const resposta = await requisicaoAutenticada("/reservas/" + reservaId + "/checkin", {
        method: "PATCH",
    });
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
}
// GET /api/reservas?status=todas|ativa|concluida (RF04)
async function buscarReservas(status) {
    const resposta = await requisicaoAutenticada("/reservas?status=" + status);
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    return await resposta.json();
}
