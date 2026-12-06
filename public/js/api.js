"use strict";
// =========================================
// MediRoom - comunicação com a API (fetch)
// =========================================
const API_URL = "http://localhost:3000/api";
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
// GET /api/recursos
async function buscarRecursos() {
    const resposta = await fetch(API_URL + "/recursos");
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    return await resposta.json();
}
// POST /api/recursos (RF01)
async function cadastrarRecurso(nome, patrimonio, tipo) {
    const resposta = await fetch(API_URL + "/recursos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: nome, patrimonio: patrimonio, tipo: tipo }),
    });
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    return await resposta.json();
}
// POST /api/reservas/checkout (RF02)
// Devolve a resposta inteira para o main.ts conseguir ver se foi 409 (conflito)
async function fazerCheckout(recursoId, responsavel, procedimento) {
    const resposta = await fetch(API_URL + "/reservas/checkout", {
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
    const resposta = await fetch(API_URL + "/reservas/" + reservaId + "/checkin", {
        method: "PATCH",
    });
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
}
// GET /api/reservas?status=todas|ativa|concluida (RF04)
async function buscarReservas(status) {
    const resposta = await fetch(API_URL + "/reservas?status=" + status);
    if (!resposta.ok) {
        throw new Error(await lerErro(resposta));
    }
    return await resposta.json();
}
