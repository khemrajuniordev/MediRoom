// =========================================
// MediRoom - manipulação da tela (DOM)
// As funções de fetch estão no api.ts
// =========================================

// Dados que vieram da API (guardados para as buscas não precisarem chamar o servidor de novo)
let listaDeRecursos: Recurso[] = [];
let listaDeReservas: Reserva[] = [];

// ---------- Elementos da página ----------
const mensagem = document.getElementById("mensagem") as HTMLParagraphElement;

// Painel
const salasEmUso = document.getElementById("salas-em-uso") as HTMLElement;
const salasDisponiveis = document.getElementById("salas-disponiveis") as HTMLElement;
const barraSalas = document.getElementById("barra-salas") as HTMLElement;
const equipEmUso = document.getElementById("equip-em-uso") as HTMLElement;
const equipDisponiveis = document.getElementById("equip-disponiveis") as HTMLElement;
const barraEquip = document.getElementById("barra-equip") as HTMLElement;
const reservasAtivas = document.getElementById("reservas-ativas") as HTMLElement;
const cartoesRecursos = document.getElementById("lista-recursos") as HTMLDivElement;
const tabelaRecentes = document.getElementById("tabela-recentes") as HTMLTableSectionElement;

// Recursos
const formCadastro = document.getElementById("form-cadastro") as HTMLFormElement;
const inputNome = document.getElementById("cadastro-nome") as HTMLInputElement;
const inputPatrimonio = document.getElementById("cadastro-patrimonio") as HTMLInputElement;
const selectTipo = document.getElementById("cadastro-tipo") as HTMLSelectElement;
const buscaRecurso = document.getElementById("busca-recurso") as HTMLInputElement;
const filtroTipo = document.getElementById("filtro-tipo") as HTMLSelectElement;
const tabelaRecursos = document.getElementById("tabela-recursos") as HTMLTableSectionElement;

// Reservas
const formCheckout = document.getElementById("form-checkout") as HTMLFormElement;
const selectRecurso = document.getElementById("checkout-recurso") as HTMLSelectElement;
const inputResponsavel = document.getElementById("checkout-responsavel") as HTMLInputElement;
const inputProcedimento = document.getElementById("checkout-procedimento") as HTMLInputElement;
const tabelaAbertas = document.getElementById("tabela-abertas") as HTMLTableSectionElement;

// Histórico
const buscaHistorico = document.getElementById("busca-historico") as HTMLInputElement;
const filtroStatus = document.getElementById("filtro-status") as HTMLSelectElement;
const tabelaHistorico = document.getElementById("tabela-historico") as HTMLTableSectionElement;

// Login, cadastro de usuário e barra do usuário
const telaLogin = document.getElementById("tela-login") as HTMLElement;
const telaCadastro = document.getElementById("tela-cadastro") as HTMLElement;
const app = document.getElementById("app") as HTMLElement;

const formLogin = document.getElementById("form-login") as HTMLFormElement;
const loginEmail = document.getElementById("login-email") as HTMLInputElement;
const loginSenha = document.getElementById("login-senha") as HTMLInputElement;
const loginAviso = document.getElementById("login-aviso") as HTMLElement;

const formCadastroUsuario = document.getElementById("form-cadastro-usuario") as HTMLFormElement;
const cadNome = document.getElementById("usuario-nome") as HTMLInputElement;
const cadEmail = document.getElementById("usuario-email-cadastro") as HTMLInputElement;
const cadPerfil = document.getElementById("usuario-perfil-cadastro") as HTMLSelectElement;
const cadSenha = document.getElementById("usuario-senha") as HTMLInputElement;
const cadConfirmar = document.getElementById("usuario-senha-confirmar") as HTMLInputElement;
const cadastroAviso = document.getElementById("cadastro-aviso") as HTMLElement;
const botaoVoltarCadastro = document.getElementById("botao-voltar-cadastro") as HTMLButtonElement;

const usuarioNomeTopo = document.getElementById("usuario-nome-topo") as HTMLElement;
const usuarioPerfil = document.getElementById("usuario-perfil") as HTMLElement;
const usuarioIniciais = document.getElementById("usuario-iniciais") as HTMLElement;
const botaoSair = document.getElementById("botao-sair") as HTMLButtonElement;
const botaoCriarPerfil = document.getElementById("botao-criar-perfil") as HTMLButtonElement;

// ---------- Perfis e permissões ----------
// ATENÇÃO: isso só esconde telas no frontend. A API não confere o perfil.

// Usuário logado (o que fica salvo na sessão - sem a senha)
interface Usuario {
  nome: string;
  email: string;
  perfil: string;
}

// Conta cadastrada (fica salva no navegador, com a senha em hash)
interface ContaUsuario {
  nome: string;
  email: string;
  perfil: string;
  senhaHash: string;
}

const TELAS = ["painel", "recursos", "reservas", "historico"];

// Quais telas cada perfil pode abrir
const PERMISSOES: Record<string, string[]> = {
  TI: TELAS,
  MEDICO: TELAS,
  ENFERMEIRA: TELAS,
};

const NOMES_PERFIS: Record<string, string> = {
  TI: "TI",
  MEDICO: "Médico",
  ENFERMEIRA: "Enfermeira",
};

// Perfil usado para as permissões do usuário logado
let perfilAtual = "";
let usuarioLogado: Usuario | null = null;

function telasPermitidas(): string[] {
  return PERMISSOES[perfilAtual] || [];
}

// Esconde do menu as telas que o perfil não pode ver
function aplicarPermissoesNoMenu(): void {
  const links = document.querySelectorAll(".menu-link");
  for (const link of links) {
    const tela = link.getAttribute("data-tela") || "";
    const itemDaLista = link.parentElement as HTMLElement;

    if (telasPermitidas().includes(tela)) {
      itemDaLista.classList.remove("escondido");
    } else {
      itemDaLista.classList.add("escondido");
    }
  }
}

// ---------- Troca de telas (menu) ----------

function trocarTela(nome: string): void {
  // se a tela não existe ou o perfil não pode ver, vai para a primeira permitida
  if (!telasPermitidas().includes(nome)) {
    nome = telasPermitidas()[0];
  }

  // esconde todas e mostra só a escolhida
  for (const tela of TELAS) {
    const secao = document.getElementById("tela-" + tela) as HTMLElement;
    secao.classList.remove("ativa");
  }
  const escolhida = document.getElementById("tela-" + nome) as HTMLElement;
  escolhida.classList.add("ativa");

  // marca o link do menu
  const links = document.querySelectorAll(".menu-link");
  for (const link of links) {
    if (link.getAttribute("data-tela") === nome) {
      link.classList.add("ativo");
    } else {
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
function textoDoErro(erro: unknown): string {
  if (erro instanceof TypeError) {
    return "servidor fora do ar. Ele está rodando?";
  }
  return (erro as Error).message;
}

function mostrarMensagem(texto: string, tipo: "sucesso" | "erro"): void {
  mensagem.textContent = texto;
  mensagem.className = "mensagem mensagem-" + tipo;
  window.scrollTo(0, 0);

  // some depois de 6 segundos
  setTimeout(function () {
    mensagem.className = "mensagem escondido";
  }, 6000);
}

function formatarData(data: string | null): string {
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

function nomeDoTipo(tipo: string): string {
  if (tipo === "SALA") {
    return "Sala cirúrgica";
  }
  return "Equipamento";
}

// Cria um elemento com classe e texto (textContent evita injeção de HTML)
function criarElemento(tag: string, classe: string, texto: string): HTMLElement {
  const elemento = document.createElement(tag);
  elemento.className = classe;
  elemento.textContent = texto;
  return elemento;
}

function criarCelula(texto: string): HTMLTableCellElement {
  const td = document.createElement("td");
  td.textContent = texto;
  return td;
}

function linhaVazia(tbody: HTMLTableSectionElement, colunas: number, texto: string): void {
  const tr = document.createElement("tr");
  const td = criarCelula(texto);
  td.colSpan = colunas;
  tr.appendChild(td);
  tbody.appendChild(tr);
}

function criarBotaoCheckin(reservaId: number, texto: string): HTMLButtonElement {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "botao botao-secundario";
  botao.textContent = texto;
  botao.addEventListener("click", function () {
    devolver(reservaId, botao);
  });
  return botao;
}

function reservasEmAberto(): Reserva[] {
  return listaDeReservas.filter(function (reserva) {
    return reserva.status === "ATIVA";
  });
}

// Procura a reserva ativa de um recurso (para saber quem está com ele)
function reservaDoRecurso(recursoId: number): Reserva | undefined {
  return reservasEmAberto().find(function (reserva) {
    return reserva.recursoId === recursoId;
  });
}

// Linha de reserva usada nas 3 tabelas (recentes, em aberto e histórico)
function criarLinhaReserva(reserva: Reserva, mostrarDevolucao: boolean): HTMLTableRowElement {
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
    } else {
      tdDevolucao.textContent = formatarData(reserva.dataDevolucao);
    }
    tr.appendChild(tdDevolucao);
  }

  const tdAcao = document.createElement("td");
  if (reserva.status === "ATIVA") {
    tdAcao.appendChild(criarBotaoCheckin(reserva.id, "Fazer check-in"));
  } else {
    tdAcao.appendChild(criarElemento("span", "etiqueta etiqueta-concluida", "Concluída"));
  }
  tr.appendChild(tdAcao);

  return tr;
}

// ---------- PAINEL ----------

function mostrarIndicadores(): void {
  let salasUso = 0;
  let salasLivres = 0;
  let equipUso = 0;
  let equipLivres = 0;

  for (const recurso of listaDeRecursos) {
    if (recurso.tipo === "SALA") {
      if (recurso.disponivel) {
        salasLivres++;
      } else {
        salasUso++;
      }
    } else {
      if (recurso.disponivel) {
        equipLivres++;
      } else {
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

function mostrarCartoesRecursos(): void {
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
    } else {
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

function mostrarRecentes(): void {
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

function mostrarTabelaRecursos(): void {
  tabelaRecursos.innerHTML = "";

  const texto = buscaRecurso.value.trim().toLowerCase();
  const tipo = filtroTipo.value;

  const filtrados = listaDeRecursos.filter(function (recurso) {
    const bateTexto =
      recurso.nome.toLowerCase().includes(texto) ||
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
    } else {
      tdStatus.appendChild(criarElemento("span", "etiqueta etiqueta-em-uso", "Em uso"));
    }
    tr.appendChild(tdStatus);

    const reserva = reservaDoRecurso(recurso.id);
    tr.appendChild(criarCelula(reserva ? reserva.responsavel : "-"));

    tabelaRecursos.appendChild(tr);
  }
}

// ---------- RESERVAS ----------

function preencherSelectRecursos(): void {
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

function mostrarAbertas(): void {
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

function mostrarHistorico(): void {
  tabelaHistorico.innerHTML = "";

  const texto = buscaHistorico.value.trim().toLowerCase();
  const status = filtroStatus.value;

  const filtradas = listaDeReservas.filter(function (reserva) {
    const bateTexto =
      reserva.recursoNome.toLowerCase().includes(texto) ||
      reserva.patrimonio.toLowerCase().includes(texto) ||
      reserva.responsavel.toLowerCase().includes(texto) ||
      reserva.procedimento.toLowerCase().includes(texto);

    let bateStatus = true;
    if (status === "ativa") {
      bateStatus = reserva.status === "ATIVA";
    } else if (status === "concluida") {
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

function desenharTudo(): void {
  mostrarIndicadores();
  mostrarCartoesRecursos();
  mostrarRecentes();
  mostrarTabelaRecursos();
  preencherSelectRecursos();
  mostrarAbertas();
  mostrarHistorico();
}

// Busca os dados na API e redesenha as 4 telas (sem recarregar a página)
async function atualizarTela(): Promise<void> {
  try {
    listaDeRecursos = await buscarRecursos();
    listaDeReservas = await buscarReservas("todas");
    desenharTudo();
  } catch (erro) {
    mostrarMensagem("Erro ao conectar com o servidor. Ele está rodando?", "erro");
  }
}

// ---------- Ações ----------

// RF01 - cadastro
formCadastro.addEventListener("submit", async function (evento) {
  evento.preventDefault();

  try {
    const novo = await cadastrarRecurso(
      inputNome.value.trim(),
      inputPatrimonio.value.trim(),
      selectTipo.value
    );
    mostrarMensagem("Recurso \"" + novo.nome + "\" cadastrado com sucesso!", "sucesso");
    formCadastro.reset();
    await atualizarTela();
  } catch (erro) {
    mostrarMensagem("Não foi possível cadastrar: " + textoDoErro(erro), "erro");
  }
});

// RF02 - retirada
formCheckout.addEventListener("submit", async function (evento) {
  evento.preventDefault();

  const recursoId = Number(selectRecurso.value);

  try {
    const resposta = await fazerCheckout(
      recursoId,
      inputResponsavel.value.trim(),
      inputProcedimento.value.trim()
    );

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
        mostrarMensagem(
          "Bloqueado: este recurso já está em uso por " + reservaAtual.responsavel +
          " (" + reservaAtual.procedimento + ") desde " + formatarData(reservaAtual.dataRetirada) + ".",
          "erro"
        );
      } else {
        mostrarMensagem("Bloqueado: " + (await lerErro(resposta)), "erro");
      }
      return;
    }

    mostrarMensagem("Não foi possível fazer a retirada: " + (await lerErro(resposta)), "erro");
  } catch (erro) {
    mostrarMensagem("Erro ao conectar com o servidor.", "erro");
  }
});

// RF03 - devolução
async function devolver(reservaId: number, botao: HTMLButtonElement): Promise<void> {
  botao.disabled = true; // evita clicar duas vezes

  try {
    await fazerCheckin(reservaId);
    mostrarMensagem("Devolução registrada! Recurso disponível novamente.", "sucesso");
    await atualizarTela();
  } catch (erro) {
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
async function gerarHash(texto: string): Promise<string> {
  const bytes = new TextEncoder().encode(texto);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash))
    .map(function (b) {
      return b.toString(16).padStart(2, "0");
    })
    .join("");
}

function lerContas(): ContaUsuario[] {
  const texto = localStorage.getItem("mediroom_contas");
  if (texto === null) {
    return [];
  }
  return JSON.parse(texto);
}

function salvarContas(contas: ContaUsuario[]): void {
  localStorage.setItem("mediroom_contas", JSON.stringify(contas));
}

function buscarConta(email: string): ContaUsuario | undefined {
  return lerContas().find(function (conta) {
    return conta.email === email.toLowerCase();
  });
}

async function criarTiPadrao(): Promise<void> {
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
  } else {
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

function mostrarAviso(caixa: HTMLElement, texto: string, tipo: "erro" | "sucesso"): void {
  caixa.textContent = texto;
  caixa.className = tipo === "erro" ? "aviso" : "aviso aviso-sucesso";
}

// Tira as bordas vermelhas e o aviso
function limparErros(form: HTMLFormElement, caixa: HTMLElement): void {
  const campos = form.querySelectorAll("input, select");
  for (const campo of campos) {
    campo.classList.remove("campo-invalido");
    campo.removeAttribute("aria-invalid");
  }
  caixa.className = "aviso escondido";
}

// Mostra o erro e marca o campo (Design System: cor + mensagem)
function erroNoCampo(caixa: HTMLElement, campo: HTMLElement, texto: string): void {
  mostrarAviso(caixa, texto, "erro");
  campo.classList.add("campo-invalido");
  campo.setAttribute("aria-invalid", "true");
  campo.focus();
}

function emailValido(email: string): boolean {
  return email.includes("@") && email.includes(".") && !email.includes(" ");
}

// ---------- Troca entre login, cadastro e sistema ----------

function mostrarLogin(): void {
  perfilAtual = "";
  usuarioLogado = null;
  botaoCriarPerfil.classList.add("escondido");
  app.classList.add("escondido");
  telaCadastro.classList.add("escondido");
  telaLogin.classList.remove("escondido");
}

function mostrarCadastro(): void {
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

function lerUsuarioSalvo(): Usuario | null {
  const texto = localStorage.getItem("mediroom_usuario");
  if (texto === null) {
    return null;
  }
  return JSON.parse(texto);
}

// Pega as iniciais do nome: "Ana Souza" -> "AS"
function iniciais(nome: string): string {
  const partes = nome.trim().split(" ");
  let resultado = partes[0].charAt(0);
  if (partes.length > 1) {
    resultado = resultado + partes[partes.length - 1].charAt(0);
  }
  return resultado.toUpperCase();
}

function entrarNoSistema(usuario: Usuario): void {
  usuarioLogado = usuario;
  telaLogin.classList.add("escondido");
  telaCadastro.classList.add("escondido");
  app.classList.remove("escondido");
  if (usuario.perfil === "TI") {
    botaoCriarPerfil.classList.remove("escondido");
  } else {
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

  const usuario: Usuario = { nome: conta.nome, email: conta.email, perfil: conta.perfil };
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

async function iniciar(): Promise<void> {
  await criarTiPadrao();

  const usuarioSalvo = lerUsuarioSalvo();
  if (usuarioSalvo !== null && usuarioSalvo.nome) {
    if (usuarioSalvo.perfil === "ADM") {
      usuarioSalvo.perfil = "TI";
      localStorage.setItem("mediroom_usuario", JSON.stringify(usuarioSalvo));
    }
    entrarNoSistema(usuarioSalvo);
  } else {
    mostrarLogin();
  }
}

iniciar();
