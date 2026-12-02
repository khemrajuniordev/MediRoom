import { RecursoHospitalar } from './RecursoHospitalar';

export class MovimentacaoReserva {

    private _dataDevolucao: Date | null = null;

    constructor(
        public id: number,
        public recurso: RecursoHospitalar,
        public responsavel: string,
        public procedimento: string,
        private _dataRetirada: Date = new Date()
    ) {
        if (!responsavel.trim()) {
            throw new Error('O responsável é obrigatório.');
        }

        if (!procedimento.trim()) {
            throw new Error('O procedimento é obrigatório.');
        }

        if (isNaN(_dataRetirada.getTime())) {
            throw new Error('Data de retirada inválida.');
        }

        this.recurso.reservar();
    }

    get dataRetirada(): Date {
        return new Date(this._dataRetirada);
    }

    get dataDevolucao(): Date | null {
        return this._dataDevolucao
            ? new Date(this._dataDevolucao)
            : null;
    }

    estaAtiva(): boolean {
        return this._dataDevolucao === null;
    }

    registrarDevolucao(dataDevolucao: Date = new Date()): void {
        if (!this.estaAtiva()) {
            throw new Error('Esta movimentação já foi encerrada.');
        }

        if (isNaN(dataDevolucao.getTime())) {
            throw new Error('Data de devolução inválida.');
        }

        if (dataDevolucao < this._dataRetirada) {
            throw new Error('A devolução não pode ser anterior à retirada.');
        }

       this.recurso.liberar();
       this._dataDevolucao = new Date(dataDevolucao);
    }
}
