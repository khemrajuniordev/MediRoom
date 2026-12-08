import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { RecursoHospitalar } from '../modelos/RecursoHospitalar';
import { MovimentacaoReserva } from '../modelos/MovimentacaoReserva';

describe('Testes da classe RecursoHospitalar', () => {

    it('deve criar um recurso disponível', () => {
        const recurso = new RecursoHospitalar(
            1, 'Sala Cirúrgica 1', 'SALA-001', 'SALA'
        );

        assert.equal(recurso.disponivel, true);
    });

    it('deve tornar o recurso indisponível ao reservar', () => {
        const recurso = new RecursoHospitalar(
            1, 'Sala Cirúrgica 1', 'SALA-001', 'SALA'
        );

        recurso.reservar();

        assert.equal(recurso.disponivel, false);
    });

    it('não deve permitir reservar um recurso indisponível', () => {
        const recurso = new RecursoHospitalar(
            1, 'Sala Cirúrgica 1', 'SALA-001', 'SALA'
        );

        recurso.reservar();

        assert.throws(() => recurso.reservar());
    });

    it('deve liberar um recurso reservado', () => {
        const recurso = new RecursoHospitalar(
            1, 'Sala Cirúrgica 1', 'SALA-001', 'SALA'
        );

        recurso.reservar();
        recurso.liberar();

        assert.equal(recurso.disponivel, true);
    });

    it('deve atualizar o cadastro sem mudar o status de uso', () => {
        const recurso = new RecursoHospitalar(
            1, 'Sala Cirúrgica 1', 'SALA-001', 'SALA'
        );
        recurso.reservar();

        recurso.atualizarCadastro('  Sala Cirúrgica 1A ', ' SALA-001A ', 'SALA');

        assert.equal(recurso.nome, 'Sala Cirúrgica 1A');
        assert.equal(recurso.patrimonio, 'SALA-001A');
        assert.equal(recurso.disponivel, false);
    });

    it('não deve aceitar edição com nome ou patrimônio vazio', () => {
        const recurso = new RecursoHospitalar(
            1, 'Sala Cirúrgica 1', 'SALA-001', 'SALA'
        );

        assert.throws(() => recurso.atualizarCadastro(' ', 'SALA-001', 'SALA'));
        assert.throws(() => recurso.atualizarCadastro('Sala', '', 'SALA'));
        assert.equal(recurso.nome, 'Sala Cirúrgica 1');
    });

    it('não deve permitir excluir um recurso em uso', () => {
        const recurso = new RecursoHospitalar(
            1, 'Desfibrilador', 'EQP-001', 'EQUIPAMENTO'
        );

        assert.doesNotThrow(() => recurso.garantirQuePodeSerExcluido());
        recurso.reservar();
        assert.throws(() => recurso.garantirQuePodeSerExcluido());
    });

});

describe('Testes da classe MovimentacaoReserva', () => {

    it('deve criar uma movimentação e reservar o recurso', () => {
        const recurso = new RecursoHospitalar(
            1, 'Desfibrilador', 'EQP-001', 'EQUIPAMENTO'
        );

        const movimentacao = new MovimentacaoReserva(
            1,
            recurso,
            'Equipe de Enfermagem',
            'Atendimento de emergência'
        );

        assert.equal(movimentacao.estaAtiva(), true);
        assert.equal(recurso.disponivel, false);
        assert.equal(movimentacao.dataDevolucao, null);
    });

    it('deve registrar a devolução e liberar o recurso', () => {
        const recurso = new RecursoHospitalar(
            1, 'Desfibrilador', 'EQP-001', 'EQUIPAMENTO'
        );

        const movimentacao = new MovimentacaoReserva(
            1,
            recurso,
            'Equipe de Enfermagem',
            'Atendimento de emergência'
        );

        movimentacao.registrarDevolucao();

        assert.equal(movimentacao.estaAtiva(), false);
        assert.equal(recurso.disponivel, true);
        assert.notEqual(movimentacao.dataDevolucao, null);
    });

    it('não deve permitir devolver uma movimentação encerrada', () => {
        const recurso = new RecursoHospitalar(
            1, 'Desfibrilador', 'EQP-001', 'EQUIPAMENTO'
        );

        const movimentacao = new MovimentacaoReserva(
            1,
            recurso,
            'Equipe de Enfermagem',
            'Atendimento de emergência'
        );

        movimentacao.registrarDevolucao();

        assert.throws(() => movimentacao.registrarDevolucao());
    });

});

