export class RecursoHospitalar {
    private _disponivel: boolean;

    constructor(
        public id: number,
        public nome: string,
        public patrimonio: string,
        public tipo: 'SALA' | 'EQUIPAMENTO',
        disponivel: boolean = true
    ) {
        if (!Number.isInteger(id) || id <= 0) {
            throw new Error('O ID deve ser um número inteiro positivo.');
        }

        if (!nome.trim()) {
            throw new Error('O nome do recurso é obrigatório.');
        }

        if (!patrimonio.trim()) {
            throw new Error('O patrimônio é obrigatório.');
        }

        this._disponivel = disponivel;
    }

    get disponivel(): boolean {
        return this._disponivel;
    }

    reservar(): void {
        if (!this._disponivel) {
            throw new Error('Recurso não está disponível.');
        }

        this._disponivel = false;
    }

    liberar(): void {
        if (this._disponivel) {
            throw new Error('Recurso já está disponível.');
        }

        this._disponivel = true;
    }
}

