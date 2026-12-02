import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { RecursoHospitalar } from '../modelos/RecursoHospitalar.js';
import { MovimentacaoReserva } from '../modelos/MovimentacaoReserva.js';
import { reservasRoutes } from '../routes/reservasRoutes.js';

describe('Testes de Check-in e Histórico de Reservas', () => {
  it('deve realizar check-in de movimentação ativa e liberar o recurso', () => {
    const recurso = new RecursoHospitalar(1, 'Sala Cirúrgica 1', 'SALA-001', 'SALA');
    const movimentacao = new MovimentacaoReserva(
      1,
      recurso,
      'Dra. Ana Silva',
      'Cirurgia Geral'
    );

    const resultado = reservasRoutes.checkin(movimentacao);

    assert.equal(resultado.sucesso, true);
    assert.equal(resultado.recursoDisponivel, true);
    assert.notEqual(resultado.dataDevolucao, null);
    assert.equal(movimentacao.estaAtiva(), false);
  });

  it('não deve permitir check-in em movimentação já encerrada', () => {
    const recurso = new RecursoHospitalar(2, 'Desfibrilador', 'EQP-002', 'EQUIPAMENTO');
    const movimentacao = new MovimentacaoReserva(
      2,
      recurso,
      'Enf. Carlos',
      'Emergência'
    );

    reservasRoutes.checkin(movimentacao);
    const segundaTentativa = reservasRoutes.checkin(movimentacao);

    assert.equal(segundaTentativa.sucesso, false);
    assert.equal(segundaTentativa.mensagem, 'Esta movimentação já foi encerrada.');
  });

  it('deve listar e filtrar o histórico entre movimentações ativas e concluídas', () => {
    const sala = new RecursoHospitalar(1, 'Sala Cirúrgica 1', 'SALA-001', 'SALA');
    const equipamento = new RecursoHospitalar(2, 'Monitor Multiparamétrico', 'EQP-003', 'EQUIPAMENTO');

    const movAtiva = new MovimentacaoReserva(1, sala, 'Dr. João', 'Ortopedia');
    const movConcluida = new MovimentacaoReserva(2, equipamento, 'Enf. Mariana', 'UTI');
    reservasRoutes.checkin(movConcluida);

    const todas = reservasRoutes.historico([movAtiva, movConcluida], 'todas');
    const ativas = reservasRoutes.historico([movAtiva, movConcluida], 'ativa');
    const concluidas = reservasRoutes.historico([movAtiva, movConcluida], 'concluida');

    assert.equal(todas.length, 2);
    assert.equal(ativas.length, 1);
    assert.equal(ativas[0]?.status, 'ATIVA');
    assert.equal(concluidas.length, 1);
    assert.equal(concluidas[0]?.status, 'CONCLUIDA');
  });
});
