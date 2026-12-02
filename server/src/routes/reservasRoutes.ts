import { MovimentacaoReserva } from '../modelos/MovimentacaoReserva.js';
import {
  realizarCheckin,
  ResultadoCheckin,
} from '../controllers/checkinController.js';
import {
  FiltroStatusReserva,
  ItemHistoricoReserva,
  listarHistoricoReservas,
} from '../controllers/historicoReservasController.js';

export const reservasRoutes = {
  checkin(movimentacao: MovimentacaoReserva, dataDevolucao?: Date): ResultadoCheckin {
    return realizarCheckin(movimentacao, dataDevolucao);
  },

  historico(
    movimentacoes: MovimentacaoReserva[],
    filtroStatus: FiltroStatusReserva = 'todas'
  ): ItemHistoricoReserva[] {
    return listarHistoricoReservas(movimentacoes, filtroStatus);
  },
};
