import { MovimentacaoReserva } from '../modelos/MovimentacaoReserva.js';

export type FiltroStatusReserva = 'todas' | 'ativa' | 'concluida';

export interface ItemHistoricoReserva {
  id: number;
  recursoId: number;
  recursoNome: string;
  patrimonio: string;
  tipo: 'SALA' | 'EQUIPAMENTO';
  responsavel: string;
  procedimento: string;
  dataRetirada: Date;
  dataDevolucao: Date | null;
  status: 'ATIVA' | 'CONCLUIDA';
}

/**
 * Monta e filtra o histórico de movimentações a partir das instâncias de reserva.
 */
export function listarHistoricoReservas(
  movimentacoes: MovimentacaoReserva[],
  filtroStatus: FiltroStatusReserva = 'todas'
): ItemHistoricoReserva[] {
  const normalizado = filtroStatus.toLowerCase();

  if (
    normalizado !== 'todas' &&
    normalizado !== 'ativa' &&
    normalizado !== 'concluida'
  ) {
    throw new Error('Filtro de status inválido. Use "todas", "ativa" ou "concluida".');
  }

  return movimentacoes
    .filter((mov) => {
      if (normalizado === 'ativa') {
        return mov.estaAtiva();
      }
      if (normalizado === 'concluida') {
        return !mov.estaAtiva();
      }
      return true;
    })
    .map((mov) => ({
      id: mov.id,
      recursoId: mov.recurso.id,
      recursoNome: mov.recurso.nome,
      patrimonio: mov.recurso.patrimonio,
      tipo: mov.recurso.tipo,
      responsavel: mov.responsavel,
      procedimento: mov.procedimento,
      dataRetirada: mov.dataRetirada,
      dataDevolucao: mov.dataDevolucao,
      status: mov.estaAtiva() ? 'ATIVA' : 'CONCLUIDA',
    }));
}
