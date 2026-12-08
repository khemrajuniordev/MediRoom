// =========================================
// MediRoom - manipulação da tela (DOM)
// As funções de fetch estão no api.ts
// =========================================

// Dados que vieram da API (guardados para as buscas não precisarem chamar o servidor de novo)
let listaDeRecursos: Recurso[] = [];
let listaDeReservas: Reserva[] = [];

// ---------- Elementos da página ----------
const mensagem = document.getElementById("mensagem") as HTMLParagraphElement;
const topoTitulo = document.querySelector(".topo-titulo") as HTMLElement;

// Painel
const salasEmUso = document.getElementById("salas-em-uso") as HTMLElement;
const salasDisponiveis = document.getElementById("salas-disponiveis") as HTMLElement;
const barraSalas = document.getElementById("barra-salas") as HTMLElement;
const equipEmUso = document.getElementById("equip-em-uso") as HTMLElement;
const equipDisponiveis = document.getElementById("equip-disponiveis") as HTMLElement;
const barraEquip = document.getElementById("barra-equip") as HTMLElement;
const reservasAtivas = document.getElementById("reservas-ativas") as HTMLElement;
const cartoesRecursos = document.getElementById("lista-recursos") as HTMLDivElement;
const linhaDoTempo = document.getElementById("linha-do-tempo") as HTMLOListElement;
const salasTotal = document.getElementById("salas-total") as HTMLElement;
const equipTotal = document.getElementById("equip-total") as HTMLElement;
const reservasMaisAntiga = document.getElementById("reservas-mais-antiga") as HTMLElement;
const anelSalas = document.getElementById("anel-salas") as unknown as SVGCircleElement;
const anelEquip = document.getElementById("anel-equip") as unknown as SVGCircleElement;
const anelReservas = document.getElementById("anel-reservas") as unknown as SVGCircleElement;
const anelReservasTexto = document.getElementById("anel-reservas-texto") as HTMLElement;

// Abas de filtro dos ativos no painel e busca do topo
const abasAtivos = document.querySelectorAll<HTMLButtonElement>(".aba");
const formBuscaGlobal = document.getElementById("form-busca-global") as HTMLFormElement;
const inputBuscaGlobal = document.getElementById("busca-global") as HTMLInputElement;
let filtroAtivos = "todos";

// Recursos
const formCadastro = document.getElementById("form-cadastro") as HTMLFormElement;
const inputNome = document.getElementById("cadastro-nome") as HTMLInputElement;
const inputPatrimonio = document.getElementById("cadastro-patrimonio") as HTMLInputElement;
const selectTipo = document.getElementById("cadastro-tipo") as HTMLSelectElement;
const buscaRecurso = document.getElementById("busca-recurso") as HTMLInputElement;
const filtroTipo = document.getElementById("filtro-tipo") as HTMLSelectElement;
const tabelaRecursos = document.getElementById("tabela-recursos") as HTMLTableSectionElement;
const tituloCadastroTexto = document.getElementById("titulo-cadastro-texto") as HTMLElement;
const botaoCadastro = document.getElementById("botao-cadastro") as HTMLButtonElement;
const botaoCancelarEdicao = document.getElementById("botao-cancelar-edicao") as HTMLButtonElement;

// Quando não é null, o formulário de cadastro está editando este recurso
let recursoEmEdicao: number | null = null;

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
const tituloCadastroUsuario = document.getElementById("titulo-cadastro-usuario") as HTMLElement;
const textoCadastroUsuario = document.getElementById("texto-cadastro-usuario") as HTMLElement;
const campoPerfilCadastro = document.getElementById("campo-perfil-cadastro") as HTMLElement;
const botaoEnviarCadastroUsuario = document.getElementById("botao-criar-perfil-enviar") as HTMLButtonElement;

// Primeiro acesso (sistema sem nenhum usuário)
const blocoPrimeiroAcesso = document.getElementById("primeiro-acesso") as HTMLElement;
const botaoPrimeiroAcesso = document.getElementById("botao-primeiro-acesso") as HTMLButtonElement;
const loginRodapeTI = document.getElementById("login-rodape-ti") as HTMLElement;

// true enquanto a tela de cadastro está criando o primeiro usuário de TI
let modoPrimeiroAcesso = false;

const usuarioNomeTopo = document.getElementById("usuario-nome-topo") as HTMLElement;
const usuarioPerfil = document.getElementById("usuario-perfil") as HTMLElement;
const usuarioIniciais = document.getElementById("usuario-iniciais") as HTMLElement;
const botaoSair = document.getElementById("botao-sair") as HTMLButtonElement;
const botaoCriarPerfil = document.getElementById("botao-criar-perfil") as HTMLButtonElement;

// ---------- Perfis e permissões ----------

const TELAS = ["painel", "recursos", "reservas", "historico"];

// Quais telas cada perfil pode abrir
const PERMISSOES: Record<string, string[]> = {
  TI: TELAS,
  MEDICO: TELAS,
  ENFERMEIRA: TELAS,
};

const NOMES_PERFIS: Record<string, string> = {
  TI: "TI",
  MEDICO: "Médico(a)",
  ENFERMEIRA: "Enfermeiro(a)",
};

function perfilValido(perfil: string): perfil is Usuario["perfil"] {
  return Object.prototype.hasOwnProperty.call(NOMES_PERFIS, perfil);
}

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

  // marca o link do menu e mostra o nome da tela no topo
  const links = document.querySelectorAll(".menu-link");
  for (const link of links) {
    if (link.getAttribute("data-tela") === nome) {
      link.classList.add("ativo");
      link.setAttribute("aria-current", "page");
      topoTitulo.textContent = (link.textContent || "").trim();
    } else {
      link.classList.remove("ativo");
      link.removeAttribute("aria-current");
    }
  }

  animarTela(escolhida);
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
    return "sem conexão com o servidor. Tente de novo em instantes.";
  }
  return (erro as Error).message;
}

// ---------- Animações ----------

// Quem pede menos movimento no sistema vê tudo sem animação
function menosMovimento(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Os itens de um contêiner entram um depois do outro (CSS: .entrada-sequencia)
function animarEmSequencia(container: Element): void {
  const filhos = Array.from(container.children) as HTMLElement[];
  filhos.forEach(function (filho, indice) {
    filho.style.setProperty("--i", String(Math.min(indice, 12)));
  });
  container.classList.remove("entrada-sequencia");
  void (container as HTMLElement).offsetWidth; // reinicia a animação
  container.classList.add("entrada-sequencia");
  // tira a classe no fim, para as atualizações automáticas não animarem de novo
  window.setTimeout(function () {
    container.classList.remove("entrada-sequencia");
  }, 1100);
}

function animarTela(tela: Element | null): void {
  if (!tela) {
    return;
  }
  tela.querySelectorAll(".indicadores, .lista-recursos, .linha-do-tempo, tbody").forEach(animarEmSequencia);
}

// Número que conta do valor antigo até o novo (indicadores do painel)
function animarNumero(elemento: HTMLElement, valor: number): void {
  const inicio = Number(elemento.textContent) || 0;
  if (inicio === valor || menosMovimento()) {
    elemento.textContent = String(valor);
    return;
  }
  const comeco = performance.now();
  const duracao = 600;
  function passo(agora: number): void {
    const progresso = Math.min(1, (agora - comeco) / duracao);
    const suave = 1 - Math.pow(1 - progresso, 3);
    elemento.textContent = String(Math.round(inicio + (valor - inicio) * suave));
    if (progresso < 1) {
      requestAnimationFrame(passo);
    }
  }
  requestAnimationFrame(passo);
}

// Mostra um círculo girando no botão enquanto espera o servidor
async function comCarregando(botao: HTMLButtonElement | null, tarefa: () => Promise<void>): Promise<void> {
  if (botao) {
    botao.classList.add("carregando");
    botao.disabled = true;
  }
  try {
    await tarefa();
  } finally {
    if (botao) {
      botao.classList.remove("carregando");
      botao.disabled = false;
    }
  }
}

let timerMensagem: number | undefined;

function mostrarMensagem(texto: string, tipo: "sucesso" | "erro"): void {
  window.clearTimeout(timerMensagem);
  // esconde e mostra de novo para a animação de entrada recomeçar
  mensagem.className = "mensagem escondido";
  void mensagem.offsetWidth;
  mensagem.textContent = texto;
  mensagem.className = "mensagem mensagem-" + tipo;
  // conflito de retirada: a mensagem treme para chamar atenção
  if (tipo === "erro" && texto.startsWith("Bloqueado")) {
    mensagem.classList.add("tremer");
  }
  window.scrollTo(0, 0);

  // some sozinha depois de 6 segundos, com uma saída suave
  timerMensagem = window.setTimeout(function () {
    mensagem.classList.add("saindo");
    timerMensagem = window.setTimeout(function () {
      mensagem.className = "mensagem escondido";
    }, 300);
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

// Linha de reserva usada nas tabelas de Reservas em aberto e Histórico
function criarLinhaReserva(reserva: Reserva, mostrarDevolucao: boolean): HTMLTableRowElement {
  const tr = document.createElement("tr");
  const ativa = reserva.status === "ATIVA";
  if (reservasQueMudaram.has(reserva.id)) {
    tr.classList.add("mudou");
  }

  tr.appendChild(criarCelulaRecurso(reserva.recursoNome, reserva.tipo, reserva.patrimonio));
  tr.appendChild(criarCelula(reserva.responsavel));
  tr.appendChild(criarCelula(reserva.procedimento));

  // retirada: data e, se ainda está fora, há quanto tempo
  tr.appendChild(
    criarCelulaDupla(formatarData(reserva.dataRetirada), ativa ? "há " + tempoDesde(reserva.dataRetirada) : "")
  );

  if (mostrarDevolucao) {
    if (ativa || !reserva.dataDevolucao) {
      const tdDevolucao = document.createElement("td");
      tdDevolucao.appendChild(criarEtiqueta("aberto"));
      tr.appendChild(tdDevolucao);
    } else {
      // devolução: data e quanto tempo o recurso ficou fora
      tr.appendChild(
        criarCelulaDupla(
          formatarData(reserva.dataDevolucao),
          "durou " + duracaoEntre(reserva.dataRetirada, reserva.dataDevolucao)
        )
      );
    }
  }

  const tdAcao = document.createElement("td");
  if (ativa) {
    tdAcao.appendChild(criarBotaoCheckin(reserva.id, "Devolver"));
  } else {
    tdAcao.appendChild(criarEtiqueta("concluida"));
  }
  tr.appendChild(tdAcao);

  return tr;
}

// Ícone do arquivo index.html (bloco <svg> com os <symbol>)
function criarIcone(nome: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "icone");
  svg.setAttribute("aria-hidden", "true");
  const uso = document.createElementNS("http://www.w3.org/2000/svg", "use");
  uso.setAttribute("href", "#i-" + nome);
  svg.appendChild(uso);
  return svg;
}

// Tempo desde uma data: "menos de 1 min", "15 min", "1 h 20 min", "2 d 3 h"
function tempoDesde(data: string): string {
  return formatarDuracao(Date.now() - new Date(data).getTime());
}

// Tempo entre duas datas (quanto durou um empréstimo)
function duracaoEntre(inicio: string, fim: string): string {
  return formatarDuracao(new Date(fim).getTime() - new Date(inicio).getTime());
}

function formatarDuracao(milissegundos: number): string {
  const minutos = Math.max(0, Math.floor(milissegundos / 60000));
  if (minutos < 1) {
    return "menos de 1 min";
  }
  if (minutos < 60) {
    return minutos + " min";
  }
  const horas = Math.floor(minutos / 60);
  if (horas < 24) {
    const resto = minutos % 60;
    return resto > 0 ? horas + " h " + resto + " min" : horas + " h";
  }
  const dias = Math.floor(horas / 24);
  const restoHoras = horas % 24;
  return restoHoras > 0 ? dias + " d " + restoHoras + " h" : dias + " d";
}

// Data curta para a linha do tempo: "hoje, 16:11", "ontem, 09:30" ou "04/12, 14:00"
function dataCurta(data: string): string {
  const d = new Date(data);
  const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const hoje = new Date();
  const ontem = new Date();
  ontem.setDate(hoje.getDate() - 1);
  if (d.toDateString() === hoje.toDateString()) {
    return "hoje, " + hora;
  }
  if (d.toDateString() === ontem.toDateString()) {
    return "ontem, " + hora;
  }
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + ", " + hora;
}

// Célula com ícone do tipo + nome (e um texto menor embaixo, se tiver)
function criarCelulaRecurso(nome: string, tipo: string, textoMenor: string): HTMLTableCellElement {
  const td = document.createElement("td");
  const caixa = document.createElement("div");
  caixa.className = "celula-recurso";

  const icone = document.createElement("span");
  icone.className = "mini-icone";
  icone.appendChild(criarIcone(tipo === "SALA" ? "sala" : "equipamento"));
  caixa.appendChild(icone);

  const textos = document.createElement("div");
  textos.appendChild(criarElemento("span", "celula-recurso-nome", nome));
  if (textoMenor) {
    textos.appendChild(criarElemento("span", "texto-pequeno", textoMenor));
  }
  caixa.appendChild(textos);

  td.appendChild(caixa);
  return td;
}

// Célula com um texto e outro menor embaixo (ex.: data + "há 20 min")
function criarCelulaDupla(texto: string, textoMenor: string): HTMLTableCellElement {
  const td = document.createElement("td");
  td.appendChild(criarElemento("span", "", texto));
  if (textoMenor) {
    td.appendChild(criarElemento("span", "texto-pequeno", textoMenor));
  }
  return td;
}

// Etiqueta de status com a bolinha colorida, igual em todas as telas
function criarEtiqueta(tipo: "disponivel" | "em-uso" | "aberto" | "concluida"): HTMLElement {
  const textos = {
    "disponivel": "Disponível",
    "em-uso": "Em uso",
    "aberto": "Em aberto",
    "concluida": "Concluída",
  };
  return criarElemento("span", "etiqueta etiqueta-ponto etiqueta-" + tipo, textos[tipo]);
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

  // o número fica grande no cartão; o texto "em uso" já está no HTML
  animarNumero(salasEmUso, salasUso);
  salasDisponiveis.textContent = textoDisponiveis(salasLivres);
  animarNumero(equipEmUso, equipUso);
  equipDisponiveis.textContent = textoDisponiveis(equipLivres);
  // o número fica vermelho só quando tem algo em uso
  salasEmUso.classList.toggle("tem-uso", salasUso > 0);
  equipEmUso.classList.toggle("tem-uso", equipUso > 0);
  animarNumero(reservasAtivas, reservasEmAberto().length);

  // contexto do número: "de 3 em uso"
  salasTotal.textContent = "de " + (salasUso + salasLivres) + " em uso";
  equipTotal.textContent = "de " + (equipUso + equipLivres) + " em uso";

  // há quanto tempo está a retirada mais antiga ainda não devolvida
  const abertas = reservasEmAberto();
  if (abertas.length === 0) {
    reservasMaisAntiga.textContent = "Nenhuma retirada em aberto";
  } else {
    let maisAntiga = abertas[0];
    for (const reserva of abertas) {
      if (new Date(reserva.dataRetirada) < new Date(maisAntiga.dataRetirada)) {
        maisAntiga = reserva;
      }
    }
    reservasMaisAntiga.textContent = "Mais antiga há " + tempoDesde(maisAntiga.dataRetirada);
  }

  // a parte vermelha da barra é a porcentagem em uso
  const totalSalas = salasUso + salasLivres;
  const totalEquip = equipUso + equipLivres;
  barraSalas.style.width = (totalSalas > 0 ? (salasUso / totalSalas) * 100 : 0) + "%";
  barraEquip.style.width = (totalEquip > 0 ? (equipUso / totalEquip) * 100 : 0) + "%";

  // anel: a parte colorida é a porcentagem em uso (o círculo tem comprimento 100)
  preencherAnel(anelSalas, totalSalas > 0 ? (salasUso / totalSalas) * 100 : 0);
  preencherAnel(anelEquip, totalEquip > 0 ? (equipUso / totalEquip) * 100 : 0);
  const totalRecursos = listaDeRecursos.length;
  preencherAnel(anelReservas, totalRecursos > 0 ? (abertas.length / totalRecursos) * 100 : 0);
  anelReservasTexto.textContent = String(abertas.length);
}

function preencherAnel(anel: SVGCircleElement, porcentagem: number): void {
  anel.style.strokeDasharray = porcentagem.toFixed(1) + " 100";
  // com 0% a ponta arredondada ainda desenharia um ponto: esconde o traço
  anel.style.opacity = porcentagem > 0 ? "1" : "0";
}

// "1 disponível" no singular, "3 disponíveis" no plural
function textoDisponiveis(quantidade: number): string {
  return quantidade + (quantidade === 1 ? " disponível" : " disponíveis");
}

function mostrarCartoesRecursos(): void {
  cartoesRecursos.innerHTML = "";

  if (listaDeRecursos.length === 0) {
    cartoesRecursos.appendChild(criarElemento("p", "lista-vazia", "Nenhum recurso cadastrado. Cadastre o primeiro em Recursos."));
    return;
  }

  // aba escolhida: todos, só os disponíveis ou só os em uso
  const filtrados = listaDeRecursos.filter(function (recurso) {
    if (filtroAtivos === "disponivel") {
      return recurso.disponivel;
    }
    if (filtroAtivos === "em-uso") {
      return !recurso.disponivel;
    }
    return true;
  });

  if (filtrados.length === 0) {
    const texto = filtroAtivos === "em-uso" ? "Nenhum recurso em uso agora." : "Nenhum recurso disponível agora.";
    cartoesRecursos.appendChild(criarElemento("p", "lista-vazia", texto));
    return;
  }

  for (const recurso of filtrados) {
    const reserva = reservaDoRecurso(recurso.id);
    const emUso = !recurso.disponivel;

    const item = document.createElement("article");
    item.className = emUso ? "item-recurso item-recurso-em-uso" : "item-recurso";
    if (recursosQueMudaram.has(recurso.id)) {
      item.classList.add("mudou");
    }

    // área de imagem: ícone grande do tipo, com a etiqueta de status no canto
    const imagem = document.createElement("div");
    imagem.className = "item-recurso-imagem";
    imagem.appendChild(criarIcone(recurso.tipo === "SALA" ? "sala" : "equipamento"));
    imagem.appendChild(criarEtiqueta(emUso ? "em-uso" : "disponivel"));
    item.appendChild(imagem);

    const corpo = document.createElement("div");
    corpo.className = "item-recurso-corpo";
    corpo.appendChild(criarElemento("p", "item-recurso-nome", recurso.nome));

    // patrimônio como plaqueta, seguido do tipo
    const detalhe = criarElemento("p", "item-recurso-detalhe", "");
    detalhe.appendChild(criarElemento("span", "patrimonio", recurso.patrimonio));
    detalhe.appendChild(document.createTextNode(" " + nomeDoTipo(recurso.tipo)));
    corpo.appendChild(detalhe);

    // em uso: quem está com ele e há quanto tempo; livre: botão para reservar
    if (emUso && reserva) {
      corpo.appendChild(criarElemento("p", "item-recurso-responsavel", reserva.responsavel));
      const tempo = criarElemento("p", "item-recurso-tempo", "");
      tempo.appendChild(criarIcone("relogio"));
      tempo.appendChild(document.createTextNode("Em uso há " + tempoDesde(reserva.dataRetirada)));
      corpo.appendChild(tempo);
      const devolverBotao = criarBotaoCheckin(reserva.id, "Devolver");
      devolverBotao.classList.add("botao-largo");
      corpo.appendChild(devolverBotao);
    } else if (!emUso) {
      corpo.appendChild(criarBotaoReservar(recurso.id));
    }

    item.appendChild(corpo);
    cartoesRecursos.appendChild(item);
  }
}

// Leva para a tela de Reservas com o recurso já escolhido
function criarBotaoReservar(recursoId: number): HTMLButtonElement {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "botao botao-secundario botao-largo";
  botao.appendChild(document.createTextNode("Retirar"));
  botao.appendChild(criarIcone("seta"));
  botao.addEventListener("click", function () {
    location.hash = "reservas";
    trocarTela("reservas"); // mostra a tela já, para o foco funcionar
    selectRecurso.value = String(recursoId);
    inputResponsavel.focus();
  });
  return botao;
}

// Linha do tempo: cada reserva vira até 2 eventos (retirada e devolução)
function mostrarRecentes(): void {
  linhaDoTempo.innerHTML = "";

  interface Evento {
    tipo: "retirada" | "devolucao";
    data: string;
    reserva: Reserva;
  }

  const eventos: Evento[] = [];
  for (const reserva of listaDeReservas) {
    eventos.push({ tipo: "retirada", data: reserva.dataRetirada, reserva: reserva });
    if (reserva.dataDevolucao) {
      eventos.push({ tipo: "devolucao", data: reserva.dataDevolucao, reserva: reserva });
    }
  }

  // mais recentes primeiro, só os 6 últimos
  eventos.sort(function (a, b) {
    return new Date(b.data).getTime() - new Date(a.data).getTime();
  });
  const ultimos = eventos.slice(0, 6);

  if (ultimos.length === 0) {
    linhaDoTempo.appendChild(criarElemento("li", "linha-do-tempo-vazia", "Nenhuma movimentação ainda."));
    return;
  }

  for (const evento of ultimos) {
    const li = document.createElement("li");
    li.className = "evento evento-" + evento.tipo;

    const marcador = document.createElement("span");
    marcador.className = "evento-marcador";
    marcador.appendChild(criarIcone(evento.tipo));
    li.appendChild(marcador);

    const texto = document.createElement("div");
    texto.className = "evento-texto";
    const acao = evento.tipo === "retirada" ? "Retirada" : "Devolução";
    texto.appendChild(criarElemento("p", "evento-titulo", acao + " · " + evento.reserva.recursoNome));
    texto.appendChild(criarElemento("p", "evento-detalhe", evento.reserva.responsavel));
    texto.appendChild(criarElemento("time", "evento-hora", dataCurta(evento.data)));
    li.appendChild(texto);

    linhaDoTempo.appendChild(li);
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
    // o tipo fica embaixo do nome (o ícone também mostra se é sala ou equipamento)
    tr.appendChild(criarCelulaRecurso(recurso.nome, recurso.tipo, nomeDoTipo(recurso.tipo)));
    const tdPatrimonio = document.createElement("td");
    tdPatrimonio.appendChild(criarElemento("span", "patrimonio", recurso.patrimonio));
    tr.appendChild(tdPatrimonio);

    const tdStatus = document.createElement("td");
    tdStatus.appendChild(criarEtiqueta(recurso.disponivel ? "disponivel" : "em-uso"));
    tr.appendChild(tdStatus);

    // responsável atual e há quanto tempo está com o recurso
    const reserva = reservaDoRecurso(recurso.id);
    if (reserva) {
      tr.appendChild(criarCelulaDupla(reserva.responsavel, "há " + tempoDesde(reserva.dataRetirada)));
    } else {
      tr.appendChild(criarCelula("-"));
    }

    tr.appendChild(criarCelulaAcoes(recurso));
    if (recurso.id === recursoEmEdicao) {
      tr.classList.add("linha-em-edicao");
    }
    if (recursosQueMudaram.has(recurso.id)) {
      tr.classList.add("mudou");
    }

    tabelaRecursos.appendChild(tr);
  }
}

// Botões Editar e Excluir de cada linha da tabela de recursos
function criarCelulaAcoes(recurso: Recurso): HTMLTableCellElement {
  const td = document.createElement("td");
  const acoes = criarElemento("div", "acoes-tabela", "");

  // botões só com ícone: o nome da ação vai no title (mouse) e no aria-label (leitor de tela)
  const botaoEditar = criarBotaoIcone("editar", "botao-icone", "Editar " + recurso.nome);
  botaoEditar.addEventListener("click", function () {
    iniciarEdicao(recurso);
  });

  const botaoExcluir = criarBotaoIcone("excluir", "botao-icone botao-icone-perigo", "Excluir " + recurso.nome);
  botaoExcluir.addEventListener("click", function () {
    confirmarExclusao(recurso, botaoExcluir);
  });

  acoes.appendChild(botaoEditar);
  acoes.appendChild(botaoExcluir);
  td.appendChild(acoes);
  return td;
}

function criarBotaoIcone(icone: string, classe: string, rotulo: string): HTMLButtonElement {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "botao " + classe;
  botao.title = rotulo;
  botao.setAttribute("aria-label", rotulo);
  botao.appendChild(criarIcone(icone));
  return botao;
}

// ---------- Editar e excluir recursos ----------

// Reaproveita o formulário de cadastro: preenche os campos e troca título e botão
function iniciarEdicao(recurso: Recurso): void {
  recursoEmEdicao = recurso.id;
  inputNome.value = recurso.nome;
  inputPatrimonio.value = recurso.patrimonio;
  selectTipo.value = recurso.tipo;

  tituloCadastroTexto.textContent = "Editar recurso";
  botaoCadastro.textContent = "Salvar alterações";
  botaoCancelarEdicao.classList.remove("escondido");
  formCadastro.classList.add("editando");
  mostrarTabelaRecursos();

  formCadastro.scrollIntoView({ behavior: "smooth", block: "start" });
  inputNome.focus({ preventScroll: true });
}

// Volta o formulário para o modo de cadastro
function sairDaEdicao(): void {
  recursoEmEdicao = null;
  formCadastro.reset();
  tituloCadastroTexto.textContent = "Cadastrar recurso";
  botaoCadastro.textContent = "Cadastrar";
  botaoCancelarEdicao.classList.add("escondido");
  formCadastro.classList.remove("editando");
  mostrarTabelaRecursos();
}

botaoCancelarEdicao.addEventListener("click", sairDaEdicao);

// Antes de pedir confirmação, avisa quando a exclusão não é permitida.
// O servidor confere as mesmas regras de novo.
async function confirmarExclusao(recurso: Recurso, botao: HTMLButtonElement): Promise<void> {
  if (!recurso.disponivel) {
    mostrarMensagem(
      "\"" + recurso.nome + "\" está em uso e não pode ser excluído. Registre a devolução primeiro.",
      "erro"
    );
    return;
  }

  const temHistorico = listaDeReservas.some(function (reserva) {
    return reserva.recursoId === recurso.id;
  });
  if (temHistorico) {
    mostrarMensagem(
      "\"" + recurso.nome + "\" já tem movimentações no histórico e não pode ser excluído, para manter a rastreabilidade.",
      "erro"
    );
    return;
  }

  const confirmou = window.confirm(
    "Excluir \"" + recurso.nome + "\" (" + recurso.patrimonio + ")?\nEsta ação não pode ser desfeita."
  );
  if (!confirmou) {
    return;
  }

  botao.disabled = true;
  try {
    await excluirRecurso(recurso.id);
    if (recursoEmEdicao === recurso.id) {
      sairDaEdicao();
    }
    mostrarMensagem("Recurso \"" + recurso.nome + "\" excluído.", "sucesso");
    await atualizarTela();
  } catch (erro) {
    mostrarMensagem("Não foi possível excluir: " + textoDoErro(erro), "erro");
    botao.disabled = false;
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
    linhaVazia(tabelaAbertas, 5, "Nenhuma retirada em aberto.");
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

// O que mudou desde o último desenho ganha um destaque rápido (CSS: .mudou)
let statusRecursos: Map<number, boolean> | null = null;
let statusReservas: Map<number, string> | null = null;
let recursosQueMudaram = new Set<number>();
let reservasQueMudaram = new Set<number>();

function calcularMudancas(): void {
  recursosQueMudaram = new Set();
  reservasQueMudaram = new Set();
  if (statusRecursos) {
    for (const recurso of listaDeRecursos) {
      if (statusRecursos.get(recurso.id) !== recurso.disponivel) {
        recursosQueMudaram.add(recurso.id);
      }
    }
  }
  if (statusReservas) {
    for (const reserva of listaDeReservas) {
      if (statusReservas.get(reserva.id) !== reserva.status) {
        reservasQueMudaram.add(reserva.id);
      }
    }
  }
  statusRecursos = new Map(listaDeRecursos.map((recurso) => [recurso.id, recurso.disponivel]));
  statusReservas = new Map(listaDeReservas.map((reserva) => [reserva.id, reserva.status]));
}

let primeiraCarga = true;

function desenharTudo(): void {
  calcularMudancas();
  mostrarIndicadores();
  mostrarCartoesRecursos();
  mostrarRecentes();
  mostrarTabelaRecursos();
  preencherSelectRecursos();
  mostrarAbertas();
  mostrarHistorico();
  // o destaque vale só para este desenho
  recursosQueMudaram.clear();
  reservasQueMudaram.clear();
}

// Busca os dados na API e redesenha as 4 telas (sem recarregar a página)
async function atualizarTela(): Promise<void> {
  try {
    listaDeRecursos = await buscarRecursos();
    listaDeReservas = await buscarReservas("todas");
    desenharTudo();
    // na primeira carga os dados chegam depois da tela: anima quando chegam
    if (primeiraCarga) {
      primeiraCarga = false;
      animarTela(document.querySelector(".tela.ativa"));
    }
  } catch (erro) {
    mostrarMensagem("Sem conexão com o servidor. Tente de novo em instantes.", "erro");
  }
}

// Os tempos ("em uso há 15 min") andam sozinhos a cada minuto
setInterval(function () {
  if (listaDeRecursos.length > 0) {
    mostrarIndicadores();
    mostrarCartoesRecursos();
    mostrarTabelaRecursos();
    mostrarAbertas();
  }
}, 60000);

// ---------- Ações ----------

// RF01 - cadastro (e edição, quando um recurso foi escolhido para editar)
formCadastro.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  await comCarregando(botaoCadastro, async function () {
    if (recursoEmEdicao !== null) {
      try {
        const editado = await editarRecurso(
          recursoEmEdicao,
          inputNome.value.trim(),
          inputPatrimonio.value.trim(),
          selectTipo.value
        );
        sairDaEdicao();
        mostrarMensagem("Recurso \"" + editado.nome + "\" atualizado.", "sucesso");
        await atualizarTela();
      } catch (erro) {
        mostrarMensagem("Não foi possível salvar: " + textoDoErro(erro), "erro");
      }
      return;
    }

    try {
      const novo = await cadastrarRecurso(
        inputNome.value.trim(),
        inputPatrimonio.value.trim(),
        selectTipo.value
      );
      mostrarMensagem("Recurso \"" + novo.nome + "\" cadastrado.", "sucesso");
      formCadastro.reset();
      await atualizarTela();
    } catch (erro) {
      mostrarMensagem("Não foi possível cadastrar: " + textoDoErro(erro), "erro");
    }
  });
});

// RF02 - retirada
formCheckout.addEventListener("submit", async function (evento) {
  evento.preventDefault();

  const recursoId = Number(selectRecurso.value);
  await comCarregando(formCheckout.querySelector<HTMLButtonElement>("button[type=submit]"), async function () {
    try {
      const resposta = await fazerCheckout(
        recursoId,
        inputResponsavel.value.trim(),
        inputProcedimento.value.trim()
      );

      if (resposta.ok) {
        mostrarMensagem("Retirada registrada.", "sucesso");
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
      mostrarMensagem("Sem conexão com o servidor. Tente de novo em instantes.", "erro");
    }
  });
});

// RF03 - devolução
async function devolver(reservaId: number, botao: HTMLButtonElement): Promise<void> {
  botao.disabled = true; // evita clicar duas vezes
  botao.classList.add("carregando");

  try {
    await fazerCheckin(reservaId);
    mostrarMensagem("Devolução registrada. O recurso está disponível de novo.", "sucesso");
    await atualizarTela();
  } catch (erro) {
    mostrarMensagem("Não foi possível registrar a devolução: " + textoDoErro(erro), "erro");
    botao.classList.remove("carregando");
    botao.disabled = false;
  }
}

// Abas do painel: Todos, Disponíveis, Em uso (não chamam a API)
abasAtivos.forEach(function (aba) {
  aba.addEventListener("click", function () {
    filtroAtivos = aba.dataset.filtro || "todos";
    abasAtivos.forEach(function (outra) {
      const escolhida = outra === aba;
      outra.classList.toggle("ativa", escolhida);
      outra.setAttribute("aria-pressed", String(escolhida));
    });
    mostrarCartoesRecursos();
    animarEmSequencia(cartoesRecursos);
  });
});

// Busca do topo: leva para Recursos já filtrado
formBuscaGlobal.addEventListener("submit", function (evento) {
  evento.preventDefault();
  buscaRecurso.value = inputBuscaGlobal.value.trim();
  location.hash = "recursos";
  trocarTela("recursos");
  mostrarTabelaRecursos();
});

// Buscas e filtros (só redesenham a tabela, sem chamar a API)
buscaRecurso.addEventListener("input", mostrarTabelaRecursos);
filtroTipo.addEventListener("change", mostrarTabelaRecursos);
buscaHistorico.addEventListener("input", mostrarHistorico);
filtroStatus.addEventListener("change", mostrarHistorico);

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
  verificarPrimeiroAcesso();
}

// Mostra "Criar o primeiro usuário de TI" só enquanto o sistema não tem nenhum usuário
async function verificarPrimeiroAcesso(): Promise<void> {
  let disponivel = false;
  try {
    disponivel = await primeiroAcessoDisponivel();
  } catch {
    disponivel = false; // sem resposta do servidor, fica o login normal
  }
  blocoPrimeiroAcesso.classList.toggle("escondido", !disponivel);
  loginRodapeTI.classList.toggle("escondido", disponivel);
}

// A mesma tela de cadastro serve para a TI criar perfis e para o primeiro acesso
function configurarCadastroUsuario(primeiroAcesso: boolean): void {
  modoPrimeiroAcesso = primeiroAcesso;
  tituloCadastroUsuario.textContent = primeiroAcesso ? "Primeiro acesso" : "Cadastrar perfil";
  textoCadastroUsuario.textContent = primeiroAcesso
    ? "Crie o primeiro usuário de TI. Depois, novos perfis são cadastrados por ele."
    : "Escolha o tipo de perfil e informe os dados de acesso.";
  campoPerfilCadastro.classList.toggle("escondido", primeiroAcesso);
  botaoEnviarCadastroUsuario.textContent = primeiroAcesso ? "Criar e entrar" : "Criar perfil";
  botaoVoltarCadastro.textContent = primeiroAcesso ? "Voltar ao login" : "Voltar ao sistema";
}

function mostrarPrimeiroAcesso(): void {
  configurarCadastroUsuario(true);
  telaLogin.classList.add("escondido");
  telaCadastro.classList.remove("escondido");
  limparErros(formCadastroUsuario, cadastroAviso);
  formCadastroUsuario.reset();
  cadNome.focus();
}

botaoPrimeiroAcesso.addEventListener("click", mostrarPrimeiroAcesso);

function mostrarCadastro(): void {
  if (usuarioLogado?.perfil !== "TI") {
    mostrarMensagem("Somente o perfil TI pode cadastrar novos perfis.", "erro");
    return;
  }
  configurarCadastroUsuario(false);
  app.classList.add("escondido");
  telaLogin.classList.add("escondido");
  telaCadastro.classList.remove("escondido");
  limparErros(formCadastroUsuario, cadastroAviso);
  cadNome.focus();
}

botaoCriarPerfil.addEventListener("click", mostrarCadastro);

botaoVoltarCadastro.addEventListener("click", function () {
  if (modoPrimeiroAcesso) {
    configurarCadastroUsuario(false);
    mostrarLogin();
    return;
  }
  if (usuarioLogado?.perfil === "TI") {
    telaCadastro.classList.add("escondido");
    app.classList.remove("escondido");
    return;
  }
  mostrarLogin();
});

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
  await comCarregando(formLogin.querySelector<HTMLButtonElement>("button[type=submit]"), async function () {
    try {
      const usuario = await fazerLogin(email, senha);
      formLogin.reset();
      entrarNoSistema(usuario);
    } catch (erro) {
      erroNoCampo(loginAviso, loginSenha, textoDoErro(erro));
      loginEmail.classList.add("campo-invalido");
      loginSenha.value = "";
    }
  });
});

// ---------- Cadastro de usuário ----------

formCadastroUsuario.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  limparErros(formCadastroUsuario, cadastroAviso);

  if (modoPrimeiroAcesso) {
    await enviarPrimeiroAcesso();
    return;
  }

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
  if (!perfilValido(perfil)) {
    erroNoCampo(cadastroAviso, cadPerfil, "Selecione um perfil válido.");
    return;
  }
  if (senha.length < 8) {
    erroNoCampo(cadastroAviso, cadSenha, "A senha precisa ter pelo menos 8 caracteres.");
    return;
  }
  if (cadConfirmar.value !== senha) {
    erroNoCampo(cadastroAviso, cadConfirmar, "As senhas não são iguais.");
    return;
  }

  try {
    await cadastrarUsuario(nome, email, perfil, senha);
    formCadastroUsuario.reset();
    telaCadastro.classList.add("escondido");
    app.classList.remove("escondido");
    mostrarMensagem("Perfil " + NOMES_PERFIS[perfil] + " criado.", "sucesso");
  } catch (erro) {
    mostrarAviso(cadastroAviso, textoDoErro(erro), "erro");
  }
});

// Primeiro acesso: mesmas validações do cadastro, sem o campo de perfil (é sempre TI)
async function enviarPrimeiroAcesso(): Promise<void> {
  const nome = cadNome.value.trim();
  const email = cadEmail.value.trim().toLowerCase();
  const senha = cadSenha.value;

  if (nome.length < 3) {
    erroNoCampo(cadastroAviso, cadNome, "Informe seu nome completo.");
    return;
  }
  if (!emailValido(email)) {
    erroNoCampo(cadastroAviso, cadEmail, "Informe um e-mail válido.");
    return;
  }
  if (senha.length < 8) {
    erroNoCampo(cadastroAviso, cadSenha, "A senha precisa ter pelo menos 8 caracteres.");
    return;
  }
  if (cadConfirmar.value !== senha) {
    erroNoCampo(cadastroAviso, cadConfirmar, "As senhas não são iguais.");
    return;
  }

  botaoEnviarCadastroUsuario.disabled = true;
  try {
    const usuario = await criarPrimeiroAcesso(nome, email, senha);
    formCadastroUsuario.reset();
    configurarCadastroUsuario(false);
    entrarNoSistema(usuario);
    mostrarMensagem("Boas-vindas! Seu usuário de TI foi criado. Use \"Cadastrar perfil\" para cadastrar o restante da equipe.", "sucesso");
  } catch (erro) {
    mostrarAviso(cadastroAviso, textoDoErro(erro), "erro");
  } finally {
    botaoEnviarCadastroUsuario.disabled = false;
  }
}

// ---------- Barra do usuário ----------

botaoSair.addEventListener("click", async function () {
  let erroLogout = "";
  try {
    await fazerLogout();
  } catch (erro) {
    erroLogout = textoDoErro(erro);
  }
  location.hash = "";
  if (recursoEmEdicao !== null) {
    sairDaEdicao();
  }
  limparErros(formLogin, loginAviso);
  mostrarLogin();
  if (erroLogout) {
    mostrarAviso(loginAviso, "A sessão local foi encerrada, mas o servidor retornou: " + erroLogout, "erro");
  }
});

// ---------- Início ----------

async function iniciar(): Promise<void> {
  try {
    const usuario = await buscarUsuarioAtual();
    if (usuario) {
      entrarNoSistema(usuario);
    } else {
      mostrarLogin();
    }
  } catch (erro) {
    mostrarLogin();
    mostrarAviso(loginAviso, "Não foi possível verificar a sessão: " + textoDoErro(erro), "erro");
  }
}

iniciar();
