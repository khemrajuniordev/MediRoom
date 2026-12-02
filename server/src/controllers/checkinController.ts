import { MovimentacaoReserva } from '../modelos/MovimentacaoReserva.js';

export interface ResultadoCheckin {
  sucesso: boolean;
  mensagem: string;
  dataDevolucao: Date | null;
  recursoDisponivel: boolean;
}

/**
 * Registra o check-in (devolução) de uma movimentação ativa e libera o recurso associado.
 */
export function realizarCheckin(
  movimentacao: MovimentacaoReserva,
  dataDevolucao: Date = new Date()
): ResultadoCheckin {
  if (!movimentacao.estaAtiva()) {
    return {
      sucesso: false,
      mensagem: 'Esta movimentação já foi encerrada.',
      dataDevolucao: movimentacao.dataDevolucao,
      recursoDisponivel: movimentacao.recurso.disponivel,
    };
  }

  try {
    movimentacao.registrarDevolucao(dataDevolucao);

    return {
      sucesso: true,
      mensagem: 'Check-in realizado com sucesso. Recurso liberado.',
      dataDevolucao: movimentacao.dataDevolucao,
      recursoDisponivel: movimentacao.recurso.disponivel,
    };
  } catch (erro) {
    const mensagemErro =
      erro instanceof Error ? erro.message : 'Erro ao processar o check-in.';

    return {
      sucesso: false,
      mensagem: mensagemErro,
      dataDevolucao: movimentacao.dataDevolucao,
      recursoDisponivel: movimentacao.recurso.disponivel,
    };
  }
}
