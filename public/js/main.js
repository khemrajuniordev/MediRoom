"use strict";
// =========================================
// MediRoom - manipulação da tela (DOM)
// As funções de fetch estão no api.ts
// =========================================
// Dados que vieram da API (guardados para as buscas não precisarem chamar o servidor de novo)
let listaDeRecursos = [];
let listaDeReservas = [];
// ---------- Elementos da página ----------
const mensagem = document.getElementById("mensagem");
// Painel
const salasEmUso = document.getElementById("salas-em-uso");
const salasDisponiveis = document.getElementById("salas-disponiveis");
const barraSalas = document.getElementById("barra-salas");
const equipEmUso = document.getElementById("equip-em-uso");
const equipDisponiveis = document.getElementById("equip-disponiveis");
const barraEquip = document.getElementById("barra-equip");
const reservasAtivas = document.getElementById("reservas-ativas");
const cartoesRecursos = document.getElementById("lista-recursos");
const tabelaRecentes = document.getElementById("tabela-recentes");
// Recursos
const formCadastro = document.getElementById("form-cadastro");
const inputNome = document.getElementById("cadastro-nome");
const inputPatrimonio = document.getElementById("cadastro-patrimonio");
const selectTipo = document.getElementById("cadastro-tipo");
const buscaRecurso = document.getElementById("busca-recurso");
const filtroTipo = document.getElementById("filtro-tipo");
const tabelaRecursos = document.getElementById("tabela-recursos");
// Reservas
const formCheckout = document.getElementById("form-checkout");
const selectRecurso = document.getElementById("checkout-recurso");
const inputResponsavel = document.getElementById("checkout-responsavel");
const inputProcedimento = document.getElementById("checkout-procedimento");
const tabelaAbertas = document.getElementById("tabela-abertas");
// Histórico
const buscaHistorico = document.getElementById("busca-historico");
const filtroStatus = document.getElementById("filtro-status");
const tabelaHistorico = document.getElementById("tabela-historico");
// Login, cadastro de usuário e barra do usuário
const telaLogin = document.getElementById("tela-login");
const telaCadastro = document.getElementById("tela-cadastro");
const app = document.getElementById("app");
const formLogin = document.getElementById("form-login");
const loginEmail = document.getElementById("login-email");
const loginSenha = document.getElementById("login-senha");
const loginAviso = document.getElementById("login-aviso");
const formCadastroUsuario = document.getElementById("form-cadastro-usuario");
const cadNome = document.getElementById("usuario-nome");
const cadEmail = document.getElementById("usuario-email-cadastro");
const cadPerfil = document.getElementById("usuario-perfil-cadastro");
const cadSenha = document.getElementById("usuario-senha");
const cadConfirmar = document.getElementById("usuario-senha-confirmar");
const cadastroAviso = document.getElementById("cadastro-aviso");
const botaoVoltarCadastro = document.getElementById("botao-voltar-cadastro");
const usuarioNomeTopo = document.getElementById("usuario-nome-topo");
const usuarioPerfil = document.getElementById("usuario-perfil");
const usuarioIniciais = document.getElementById("usuario-iniciais");
const botaoSair = document.getElementById("botao-sair");
const botaoCriarPerfil = document.getElementById("botao-criar-perfil");
const TELAS = ["painel", "recursos", "reservas", "historico"];
// Quais telas cada perfil pode abrir
const PERMISSOES = {
    TI: TELAS,
    MEDICO: TELAS,
    ENFERMEIRA: TELAS,
};
const NOMES_PERFIS = {
    TI: "TI",
    MEDICO: "Médico",
    ENFERMEIRA: "Enfermeira",
};
// Perfil usado para as permissões do usuário logado
let perfilAtual = "";
let usuarioLogado = null;
function telasPermitidas() {
    return PERMISSOES[perfilAtual] || [];
}
// Esconde do menu as telas que o perfil não pode ver
function aplicarPermissoesNoMenu() {
    const links = document.querySelectorAll(".menu-link");
    for (const link of links) {
        const tela = link.getAttribute("data-tela") || "";
        const itemDaLista = link.parentElement;
        if (telasPermitidas().includes(tela)) {
            itemDaLista.classList.remove("escondido");
        }
        else {
            itemDaLista.classList.add("escondido");
        }
    }
}
// ---------- Troca de telas (menu) ----------
function trocarTela(nome) {
    // se a tela não existe ou o perfil não pode ver, vai para a primeira permitida
    if (!telasPermitidas().includes(nome)) {
        nome = telasPermitidas()[0];
    }
    // esconde todas e mostra só a escolhida
    for (const tela of TELAS) {
        const secao = document.getElementById("tela-" + tela);
        secao.classList.remove("ativa");
    }
    const escolhida = document.getElementById("tela-" + nome);
    escolhida.classList.add("ativa");
    // marca o link do menu
    const links = document.querySelectorAll(".menu-link");
    for (const link of links) {
        if (link.getAttribute("data-tela") === nome) {
            link.classList.add("ativo");
        }
        else {
            link.classList.remove("ativo");
        }
    }
    window.scrollTo(0, 0);
}
// Os links usam #painel, #recursos... então é só olhar o endereço
window.addEventListener("hashchange", function () {
    if (perfilAtual === "") {
        return; // ainda não fez login
    }
    trocarTela(location.hash.replace("#", ""));
});
// ---------- Funções de ajuda ----------
// Quando o servidor está desligado o fetch dá TypeError ("Failed to fetch")
function textoDoErro(erro) {
    if (erro instanceof TypeError) {
        return "servidor fora do ar. Ele está rodando?";
    }
    return erro.message;
}
function mostrarMensagem(texto, tipo) {
    mensagem.textContent = texto;
    mensagem.className = "mensagem mensagem-" + tipo;
    window.scrollTo(0, 0);
    // some depois de 6 segundos
    setTimeout(function () {
        mensagem.className = "mensagem escondido";
    }, 6000);
}
function formatarData(data) {
    if (data === null) {
        return "-";
    }
    return new Date(data).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}
function nomeDoTipo(tipo) {
    if (tipo === "SALA") {
        return "Sala cirúrgica";
    }
    return "Equipamento";
}
// Cria um elemento com classe e texto (textContent evita injeção de HTML)
function criarElemento(tag, classe, texto) {
    const elemento = document.createElement(tag);
    elemento.className = classe;
    elemento.textContent = texto;
    return elemento;
}
function criarCelula(texto) {
    const td = document.createElement("td");
    td.textContent = texto;
    return td;
}
function linhaVazia(tbody, colunas, texto) {
    const tr = document.createElement("tr");
    const td = criarCelula(texto);
    td.colSpan = colunas;
    tr.appendChild(td);
    tbody.appendChild(tr);
}
function criarBotaoCheckin(reservaId, texto) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "botao botao-secundario";
    botao.textContent = texto;
    botao.addEventListener("click", function () {
        devolver(reservaId, botao);
    });
    return botao;
}
function reservasEmAberto() {
    return listaDeReservas.filter(function (reserva) {
        return reserva.status === "ATIVA";
    });
}
// Procura a reserva ativa de um recurso (para saber quem está com ele)
function reservaDoRecurso(recursoId) {
    return reservasEmAberto().find(function (reserva) {
        return reserva.recursoId === recursoId;
    });
}
// Linha de reserva usada nas 3 tabelas (recentes, em aberto e histórico)
function criarLinhaReserva(reserva, mostrarDevolucao) {
    const tr = document.createElement("tr");
    // Ativo + patrimônio embaixo
    const tdAtivo = document.createElement("td");
    tdAtivo.appendChild(criarElemento("span", "", reserva.recursoNome));
    tdAtivo.appendChild(criarElemento("span", "texto-pequeno", reserva.patrimonio));
    tr.appendChild(tdAtivo);
    tr.appendChild(criarCelula(reserva.responsavel));
    tr.appendChild(criarCelula(reserva.procedimento));
    tr.appendChild(criarCelula(formatarData(reserva.dataRetirada)));
    if (mostrarDevolucao) {
        const tdDevolucao = document.createElement("td");
        if (reserva.status === "ATIVA") {
            tdDevolucao.appendChild(criarElemento("span", "etiqueta etiqueta-aberto", "Em aberto"));
        }
        else {
            tdDevolucao.textContent = formatarData(reserva.dataDevolucao);
        }
        tr.appendChild(tdDevolucao);
    }
    const tdAcao = document.createElement("td");
    if (reserva.status === "ATIVA") {
        tdAcao.appendChild(criarBotaoCheckin(reserva.id, "Fazer check-in"));
    }
    else {
        tdAcao.appendChild(criarElemento("span", "etiqueta etiqueta-concluida", "Concluída"));
    }
    tr.appendChild(tdAcao);
    return tr;
}
// ---------- PAINEL ----------
function mostrarIndicadores() {
    let salasUso = 0;
    let salasLivres = 0;
    let equipUso = 0;
    let equipLivres = 0;
    for (const recurso of listaDeRecursos) {
        if (recurso.tipo === "SALA") {
            if (recurso.disponivel) {
                salasLivres++;
            }
            else {
                salasUso++;
            }
        }
        else {
            if (recurso.disponivel) {
                equipLivres++;
            }
            else {
                equipUso++;
            }
        }
    }
    salasEmUso.textContent = salasUso + " em uso";
    salasDisponiveis.textContent = salasLivres + " disponíveis";
    equipEmUso.textContent = equipUso + " em uso";
    equipDisponiveis.textContent = equipLivres + " disponíveis";
    reservasAtivas.textContent = String(reservasEmAberto().length);
    // a parte vermelha da barra é a porcentagem em uso
    const totalSalas = salasUso + salasLivres;
    const totalEquip = equipUso + equipLivres;
    barraSalas.style.width = (totalSalas > 0 ? (salasUso / totalSalas) * 100 : 0) + "%";
    barraEquip.style.width = (totalEquip > 0 ? (equipUso / totalEquip) * 100 : 0) + "%";
}
function mostrarCartoesRecursos() {
    cartoesRecursos.innerHTML = "";
    if (listaDeRecursos.length === 0) {
        cartoesRecursos.appendChild(criarElemento("p", "", "Nenhum recurso cadastrado."));
        return;
    }
    for (const recurso of listaDeRecursos) {
        const item = document.createElement("article");
        item.className = "item-recurso";
        const info = document.createElement("div");
        if (recurso.disponivel) {
            info.appendChild(criarElemento("span", "etiqueta etiqueta-disponivel", "Disponível"));
        }
        else {
            info.appendChild(criarElemento("span", "etiqueta etiqueta-em-uso", "Em uso"));
        }
        info.appendChild(criarElemento("p", "item-recurso-nome", recurso.nome));
        info.appendChild(criarElemento("p", "item-recurso-detalhe", recurso.patrimonio));
        item.appendChild(info);
        // se está em uso, mostra o responsável e o botão de devolver
        const reserva = reservaDoRecurso(recurso.id);
        if (!recurso.disponivel && reserva) {
            info.appendChild(criarElemento("p", "item-recurso-detalhe", "Resp: " + reserva.responsavel));
            item.appendChild(criarBotaoCheckin(reserva.id, "Devolver (check-in)"));
        }
        cartoesRecursos.appendChild(item);
    }
}
function mostrarRecentes() {
    tabelaRecentes.innerHTML = "";
    // só as 5 últimas (a API já manda da mais nova para a mais antiga)
    const recentes = listaDeReservas.slice(0, 5);
    if (recentes.length === 0) {
        linhaVazia(tabelaRecentes, 6, "Nenhuma movimentação ainda.");
        return;
    }
    for (const reserva of recentes) {
        tabelaRecentes.appendChild(criarLinhaReserva(reserva, true));
    }
}
// ---------- RECURSOS ----------
function mostrarTabelaRecursos() {
    tabelaRecursos.innerHTML = "";
    const texto = buscaRecurso.value.trim().toLowerCase();
    const tipo = filtroTipo.value;
    const filtrados = listaDeRecursos.filter(function (recurso) {
        const bateTexto = recurso.nome.toLowerCase().includes(texto) ||
            recurso.patrimonio.toLowerCase().includes(texto);
        const bateTipo = tipo === "" || recurso.tipo === tipo;
        return bateTexto && bateTipo;
    });
    if (filtrados.length === 0) {
        linhaVazia(tabelaRecursos, 5, "Nenhum recurso encontrado.");
        return;
    }
    for (const recurso of filtrados) {
        const tr = document.createElement("tr");
        tr.appendChild(criarCelula(recurso.nome));
        tr.appendChild(criarCelula(recurso.patrimonio));
        tr.appendChild(criarCelula(nomeDoTipo(recurso.tipo)));
        const tdStatus = document.createElement("td");
        if (recurso.disponivel) {
            tdStatus.appendChild(criarElemento("span", "etiqueta etiqueta-disponivel", "Disponível"));
        }
        else {
            tdStatus.appendChild(criarElemento("span", "etiqueta etiqueta-em-uso", "Em uso"));
        }
        tr.appendChild(tdStatus);
        const reserva = reservaDoRecurso(recurso.id);
        tr.appendChild(criarCelula(reserva ? reserva.responsavel : "-"));
        tabelaRecursos.appendChild(tr);
    }
}
// ---------- RESERVAS ----------
function preencherSelectRecursos() {
    // Mostra todos (até os em uso) para dar para testar o cenário de conflito na banca
    const valorAnterior = selectRecurso.value;
    selectRecurso.innerHTML = "";
    const opcaoVazia = document.createElement("option");
    opcaoVazia.value = "";
    opcaoVazia.textContent = "Selecionar recurso";
    selectRecurso.appendChild(opcaoVazia);
    for (const recurso of listaDeRecursos) {
        const opcao = document.createElement("option");
        opcao.value = String(recurso.id);
        let texto = recurso.nome + " - " + recurso.patrimonio;
        if (!recurso.disponivel) {
            texto = texto + " (em uso)";
        }
        opcao.textContent = texto;
        selectRecurso.appendChild(opcao);
    }
    selectRecurso.value = valorAnterior;
}
function mostrarAbertas() {
    tabelaAbertas.innerHTML = "";
    const abertas = reservasEmAberto();
    if (abertas.length === 0) {
        linhaVazia(tabelaAbertas, 5, "Nenhuma reserva em aberto.");
        return;
    }
    for (const reserva of abertas) {
        tabelaAbertas.appendChild(criarLinhaReserva(reserva, false));
    }
}
// ---------- HISTÓRICO ----------
function mostrarHistorico() {
    tabelaHistorico.innerHTML = "";
    const texto = buscaHistorico.value.trim().toLowerCase();
    const status = filtroStatus.value;
    const filtradas = listaDeReservas.filter(function (reserva) {
        const bateTexto = reserva.recursoNome.toLowerCase().includes(texto) ||
            reserva.patrimonio.toLowerCase().includes(texto) ||
            reserva.responsavel.toLowerCase().includes(texto) ||
            reserva.procedimento.toLowerCase().includes(texto);
        let bateStatus = true;
        if (status === "ativa") {
            bateStatus = reserva.status === "ATIVA";
        }
        else if (status === "concluida") {
            bateStatus = reserva.status === "CONCLUIDA";
        }
        return bateTexto && bateStatus;
    });
    if (filtradas.length === 0) {
        linhaVazia(tabelaHistorico, 6, "Nenhuma movimentação encontrada.");
        return;
    }
    for (const reserva of filtradas) {
        tabelaHistorico.appendChild(criarLinhaReserva(reserva, true));
    }
}
// ---------- Carregar tudo ----------
function desenharTudo() {
    mostrarIndicadores();
    mostrarCartoesRecursos();
    mostrarRecentes();
    mostrarTabelaRecursos();
    preencherSelectRecursos();
    mostrarAbertas();
    mostrarHistorico();
}
// Busca os dados na API e redesenha as 4 telas (sem recarregar a página)
async function atualizarTela() {
    try {
        listaDeRecursos = await buscarRecursos();
        listaDeReservas = await buscarReservas("todas");
        desenharTudo();
    }
    catch (erro) {
        mostrarMensagem("Erro ao conectar com o servidor. Ele está rodando?", "erro");
    }
}
// ---------- Ações ----------
// RF01 - cadastro
formCadastro.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    try {
        const novo = await cadastrarRecurso(inputNome.value.trim(), inputPatrimonio.value.trim(), selectTipo.value);
        mostrarMensagem("Recurso \"" + novo.nome + "\" cadastrado com sucesso!", "sucesso");
        formCadastro.reset();
        await atualizarTela();
    }
    catch (erro) {
        mostrarMensagem("Não foi possível cadastrar: " + textoDoErro(erro), "erro");
    }
});
// RF02 - retirada
formCheckout.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const recursoId = Number(selectRecurso.value);
    try {
        const resposta = await fazerCheckout(recursoId, inputResponsavel.value.trim(), inputProcedimento.value.trim());
        if (resposta.ok) {
            mostrarMensagem("Retirada registrada com sucesso!", "sucesso");
            formCheckout.reset();
            await atualizarTela();
            return;
        }
        // 409 = recurso já está em uso. Mostra quem está com ele (auditoria)
        if (resposta.status === 409) {
            await atualizarTela();
            const reservaAtual = reservaDoRecurso(recursoId);
            if (reservaAtual) {
                mostrarMensagem("Bloqueado: este recurso já está em uso por " + reservaAtual.responsavel +
                    " (" + reservaAtual.procedimento + ") desde " + formatarData(reservaAtual.dataRetirada) + ".", "erro");
            }
            else {
                mostrarMensagem("Bloqueado: " + (await lerErro(resposta)), "erro");
            }
            return;
        }
        mostrarMensagem("Não foi possível fazer a retirada: " + (await lerErro(resposta)), "erro");
    }
    catch (erro) {
        mostrarMensagem("Erro ao conectar com o servidor.", "erro");
    }
});
// RF03 - devolução
async function devolver(reservaId, botao) {
    botao.disabled = true; // evita clicar duas vezes
    try {
        await fazerCheckin(reservaId);
        mostrarMensagem("Devolução registrada! Recurso disponível novamente.", "sucesso");
        await atualizarTela();
    }
    catch (erro) {
        mostrarMensagem("Não foi possível fazer o check-in: " + textoDoErro(erro), "erro");
        botao.disabled = false;
    }
}
// Buscas e filtros (só redesenham a tabela, sem chamar a API)
buscaRecurso.addEventListener("input", mostrarTabelaRecursos);
filtroTipo.addEventListener("change", mostrarTabelaRecursos);
buscaHistorico.addEventListener("input", mostrarHistorico);
filtroStatus.addEventListener("change", mostrarHistorico);
// ---------- Contas de usuário ----------
// ATENÇÃO: o backend não tem tabela de usuários, então as contas ficam
// no localStorage do navegador. Serve para a demonstração, não é seguro.
const TI_PADRAO_EMAIL = "ti@mediroom.local";
const TI_PADRAO_SENHA = "ti12345";
// Transforma a senha em um código (SHA-256) para não guardar a senha pura
async function gerarHash(texto) {
    const bytes = new TextEncoder().encode(texto);
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash))
        .map(function (b) {
        return b.toString(16).padStart(2, "0");
    })
        .join("");
}
function lerContas() {
    const texto = localStorage.getItem("mediroom_contas");
    if (texto === null) {
        return [];
    }
    return JSON.parse(texto);
}
function salvarContas(contas) {
    localStorage.setItem("mediroom_contas", JSON.stringify(contas));
}
function buscarConta(email) {
    return lerContas().find(function (conta) {
        return conta.email === email.toLowerCase();
    });
}
async function criarTiPadrao() {
    const contas = lerContas();
    let alterouContas = false;
    for (const conta of contas) {
        if (conta.perfil === "ADM") {
            conta.perfil = "TI";
            alterouContas = true;
        }
    }
    const contaTiPadrao = contas.find(function (conta) {
        return conta.email === TI_PADRAO_EMAIL;
    });
    if (contaTiPadrao) {
        if (contaTiPadrao.perfil !== "TI") {
            contaTiPadrao.perfil = "TI";
            alterouContas = true;
        }
    }
    else {
        contas.push({
            nome: "TI",
            email: TI_PADRAO_EMAIL,
            perfil: "TI",
            senhaHash: await gerarHash(TI_PADRAO_SENHA),
        });
        alterouContas = true;
    }
    if (alterouContas) {
        salvarContas(contas);
    }
}
// ---------- Avisos e erros dos formulários ----------
function mostrarAviso(caixa, texto, tipo) {
    caixa.textContent = texto;
    caixa.className = tipo === "erro" ? "aviso" : "aviso aviso-sucesso";
}
// Tira as bordas vermelhas e o aviso
function limparErros(form, caixa) {
    const campos = form.querySelectorAll("input, select");
    for (const campo of campos) {
        campo.classList.remove("campo-invalido");
        campo.removeAttribute("aria-invalid");
    }
    caixa.className = "aviso escondido";
}
// Mostra o erro e marca o campo (Design System: cor + mensagem)
function erroNoCampo(caixa, campo, texto) {
    mostrarAviso(caixa, texto, "erro");
    campo.classList.add("campo-invalido");
    campo.setAttribute("aria-invalid", "true");
    campo.focus();
}
function emailValido(email) {
    return email.includes("@") && email.includes(".") && !email.includes(" ");
}
// ---------- Troca entre login, cadastro e sistema ----------
function mostrarLogin() {
    perfilAtual = "";
    usuarioLogado = null;
    botaoCriarPerfil.classList.add("escondido");
    app.classList.add("escondido");
    telaCadastro.classList.add("escondido");
    telaLogin.classList.remove("escondido");
}
function mostrarCadastro() {
    if (usuarioLogado?.perfil !== "TI") {
        mostrarMensagem("Somente o perfil TI pode cadastrar novos perfis.", "erro");
        return;
    }
    app.classList.add("escondido");
    telaLogin.classList.add("escondido");
    telaCadastro.classList.remove("escondido");
    limparErros(formCadastroUsuario, cadastroAviso);
    cadNome.focus();
}
botaoCriarPerfil.addEventListener("click", mostrarCadastro);
botaoVoltarCadastro.addEventListener("click", function () {
    if (usuarioLogado?.perfil === "TI") {
        telaCadastro.classList.add("escondido");
        app.classList.remove("escondido");
        return;
    }
    mostrarLogin();
});
function lerUsuarioSalvo() {
    const texto = localStorage.getItem("mediroom_usuario");
    if (texto === null) {
        return null;
    }
    return JSON.parse(texto);
}
// Pega as iniciais do nome: "Ana Souza" -> "AS"
function iniciais(nome) {
    const partes = nome.trim().split(" ");
    let resultado = partes[0].charAt(0);
    if (partes.length > 1) {
        resultado = resultado + partes[partes.length - 1].charAt(0);
    }
    return resultado.toUpperCase();
}
function entrarNoSistema(usuario) {
    usuarioLogado = usuario;
    telaLogin.classList.add("escondido");
    telaCadastro.classList.add("escondido");
    app.classList.remove("escondido");
    if (usuario.perfil === "TI") {
        botaoCriarPerfil.classList.remove("escondido");
    }
    else {
        botaoCriarPerfil.classList.add("escondido");
    }
    usuarioNomeTopo.textContent = usuario.nome;
    usuarioPerfil.textContent = NOMES_PERFIS[usuario.perfil];
    usuarioIniciais.textContent = iniciais(usuario.nome);
    perfilAtual = usuario.perfil;
    aplicarPermissoesNoMenu();
    trocarTela(location.hash.replace("#", ""));
    atualizarTela();
}
// ---------- Login ----------
formLogin.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    limparErros(formLogin, loginAviso);
    const email = loginEmail.value.trim().toLowerCase();
    const senha = loginSenha.value;
    if (!emailValido(email)) {
        erroNoCampo(loginAviso, loginEmail, "Informe um e-mail válido.");
        return;
    }
    if (senha === "") {
        erroNoCampo(loginAviso, loginSenha, "Informe sua senha.");
        return;
    }
    const conta = buscarConta(email);
    const hash = await gerarHash(senha);
    // mesma mensagem nos dois casos, para não contar se o e-mail existe
    if (!conta || conta.senhaHash !== hash) {
        erroNoCampo(loginAviso, loginSenha, "E-mail ou senha incorretos.");
        loginEmail.classList.add("campo-invalido");
        loginSenha.value = "";
        return;
    }
    const usuario = { nome: conta.nome, email: conta.email, perfil: conta.perfil };
    localStorage.setItem("mediroom_usuario", JSON.stringify(usuario));
    formLogin.reset();
    entrarNoSistema(usuario);
});
// ---------- Cadastro de usuário ----------
formCadastroUsuario.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    limparErros(formCadastroUsuario, cadastroAviso);
    if (usuarioLogado?.perfil !== "TI") {
        mostrarAviso(cadastroAviso, "Somente o perfil TI pode cadastrar novos perfis.", "erro");
        return;
    }
    const nome = cadNome.value.trim();
    const email = cadEmail.value.trim().toLowerCase();
    const perfil = cadPerfil.value;
    const senha = cadSenha.value;
    // valida um campo de cada vez, de cima para baixo
    if (nome.length < 3) {
        erroNoCampo(cadastroAviso, cadNome, "Informe seu nome completo.");
        return;
    }
    if (!emailValido(email)) {
        erroNoCampo(cadastroAviso, cadEmail, "Informe um e-mail válido.");
        return;
    }
    if (buscarConta(email)) {
        erroNoCampo(cadastroAviso, cadEmail, "Já existe uma conta com este e-mail.");
        return;
    }
    if (!Object.prototype.hasOwnProperty.call(NOMES_PERFIS, perfil)) {
        erroNoCampo(cadastroAviso, cadPerfil, "Selecione um perfil válido.");
        return;
    }
    if (senha.length < 6) {
        erroNoCampo(cadastroAviso, cadSenha, "A senha precisa ter pelo menos 6 caracteres.");
        return;
    }
    if (cadConfirmar.value !== senha) {
        erroNoCampo(cadastroAviso, cadConfirmar, "As senhas não são iguais.");
        return;
    }
    const contas = lerContas();
    contas.push({
        nome: nome,
        email: email,
        perfil: perfil,
        senhaHash: await gerarHash(senha),
    });
    salvarContas(contas);
    formCadastroUsuario.reset();
    telaCadastro.classList.add("escondido");
    app.classList.remove("escondido");
    mostrarMensagem("Perfil " + NOMES_PERFIS[perfil] + " criado com sucesso.", "sucesso");
});
// ---------- Barra do usuário ----------
botaoSair.addEventListener("click", function () {
    localStorage.removeItem("mediroom_usuario");
    location.hash = "";
    limparErros(formLogin, loginAviso);
    mostrarLogin();
});
// ---------- Início ----------
async function iniciar() {
    await criarTiPadrao();
    const usuarioSalvo = lerUsuarioSalvo();
    if (usuarioSalvo !== null && usuarioSalvo.nome) {
        if (usuarioSalvo.perfil === "ADM") {
            usuarioSalvo.perfil = "TI";
            localStorage.setItem("mediroom_usuario", JSON.stringify(usuarioSalvo));
        }
        entrarNoSistema(usuarioSalvo);
    }
    else {
        mostrarLogin();
    }
}
iniciar();
