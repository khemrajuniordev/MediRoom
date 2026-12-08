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

    // Edição do cadastro: muda nome, patrimônio e tipo.
    // O status (_disponivel) não é editável: só muda por reservar() e liberar().
    atualizarCadastro(nome: string, patrimonio: string, tipo: 'SALA' | 'EQUIPAMENTO'): void {
        if (!nome.trim()) {
            throw new Error('O nome do recurso é obrigatório.');
        }

        if (!patrimonio.trim()) {
            throw new Error('O patrimônio é obrigatório.');
        }

        this.nome = nome.trim();
        this.patrimonio = patrimonio.trim();
        this.tipo = tipo;
    }

    // Um recurso em uso não pode sumir do sistema no meio de um procedimento.
    garantirQuePodeSerExcluido(): void {
        if (!this._disponivel) {
            throw new Error('Recurso em uso não pode ser excluído. Registre a devolução primeiro.');
        }
    }
}

