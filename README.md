MediRoom — Sistema de Rastreabilidade Hospitalar

Trilha Fullstack TypeScript | Projeto 06

Aplicação web para gerenciamento de disponibilidade de salas cirúrgicas e controle operacional de empréstimo (check-out e check-in) de equipamentos médicos portáteis críticos (desfibriladores, aparelhos de ultrassom, monitores multiparamétricos, entre outros) entre equipes médicas.

Índice

Visão Geral e Requisitos

Arquitetura e Tecnologias

Estrutura de Pastas

Pré-requisitos

Banco de Dados (PostgreSQL)

Instalação e Execução

Rotas da API REST

Cenários de Validação (Banca)

Equipe e Divisão de Responsabilidades

Visão Geral e Requisitos

O MediRoom resolve o gargalo de localização e disponibilidade de ativos críticos em ambientes hospitalares, garantindo rastreabilidade e bloqueio automático contra retiradas simultâneas:

RF01 — Cadastro de Ativos: Cadastra salas cirúrgicas e equipamentos médicos com código de patrimonio único (UNIQUE) e status inicial disponivel = true.

RF02 — Retirada (Check-out): Registra o empréstimo exigindo responsavel (equipe/profissional) e procedimento, alterando o ativo para disponivel = false e bloqueando novas retiradas enquanto estiver em uso.

RF03 — Devolução (Check-in): Registra o retorno do equipamento ou liberação da sala, preenchendo data_devolucao e restaurando disponivel = true.

RF04 — Histórico de Reservas: Lista movimentações ativas (data_devolucao IS NULL) e concluídas com identificação do responsável, procedimento, recurso e timestamps.

🛠 Arquitetura e Tecnologias

Backend: Node.js, Express, TypeScript (Programação Orientada a Objetos com encapsulamento de estado nas classes RecursoHospitalar e MovimentacaoReserva)

Banco de Dados: PostgreSQL (pg)

Frontend: HTML5 Semântico (acessível com <label for="...">), CSS3 Responsivo e TypeScript puro (manipulação assíncrona via DOM e fetch sem recarregamento de página)

Estrutura de Pastas

MediRoom/
├── db/
│   ├── schema.sql                  # Criação das tabelas, FKs e constraints
│   └── seed.sql                    # Massa de dados sintéticos para testes e banca
├── docs/
│   └── cenarios-banca.md           # Roteiro detalhado dos testes Regular e Conflito
├── public/
│   ├── ts/
│   │   ├── api.ts                  # Comunicação assíncrona (Fetch API) com o backend
│   │   └── main.ts                 # Manipulação dinâmica do DOM e eventos
│   ├── index.html                  # Interface principal em HTML5 semântico
│   └── styles.css                  # Estilização responsiva e badges de status
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.ts         # Pool de conexão com o PostgreSQL
│   │   ├── controllers/
│   │   │   ├── checkoutController.ts # Lógica de listagem, cadastro e check-out
│   │   │   └── checkinController.ts  # Lógica de check-in e histórico de reservas
│   │   ├── models/
│   │   │   ├── RecursoHospitalar.ts  # Entidade OO com métodos reservar() e liberar()
│   │   │   └── MovimentacaoReserva.ts # Entidade OO de vínculo operacional da reserva
│   │   ├── routes/
│   │   │   ├── recursosRoutes.ts   # Endpoints /api/recursos e /api/reservas/checkout
│   │   │   └── reservasRoutes.ts   # Endpoints /api/reservas e /api/reservas/:id/checkin
│   │   ├── testar-db.ts            # Script de verificação de conexão com o banco
│   │   └── server.ts               # Ponto de entrada do servidor Express
│   ├── .env.example                # Modelo de variáveis de ambiente
│   ├── package.json                # Dependências e scripts do servidor
│   └── tsconfig.json               # Configuração do compilador TypeScript
└── README.md                       # Documentação do projeto


Pré-requisitos

Antes de iniciar, certifique-se de ter instalado em sua máquina:

PostgreSQL (com pgAdmin ou psql)

Node.js (v18 ou superior)

Git

🗄 Banco de Dados (PostgreSQL)

Configuração

Crie o banco mediroom:

No pgAdmin: botão direito em Databases > Create > Database (nome: mediroom).

Ou via terminal (psql):

psql -U postgres -c "CREATE DATABASE mediroom;"


Crie as tabelas: execute db/schema.sql no banco mediroom.

psql -U postgres -d mediroom -f db/schema.sql


Carregue os dados de exemplo: execute db/seed.sql.

psql -U postgres -d mediroom -f db/seed.sql


Configure a conexão: dentro de server/, rode npm install, copie .env.example para .env e troque SUA_SENHA pela senha do seu PostgreSQL:

cd server
npm install
cp .env.example .env


Teste a conexão: em server/, rode:

npx tsx src/testar-db.ts


Resultado esperado: Deve aparecer "Conexão OK!" e a tabela com 4 recursos cadastrados.

Se a conexão falhar, confira a senha no .env, a porta (padrão 5432) e certifique-se de que o comando foi rodado dentro da pasta server/.

Instalação e Execução

Clonar o repositório:

git clone https://github.com/khemrajuniordev/MediRoom.git
cd MediRoom


Iniciar o servidor (dentro de server/):

cd server
npm run dev


Acessar a aplicação no navegador:
http://localhost:3000

Rotas da API REST

Método

Rota

Descrição

Requisito

GET

/api/recursos

Lista todos os ativos hospitalares e seus status atuais (disponivel).

Geral

POST

/api/recursos

Cadastra uma nova sala cirúrgica ou equipamento com patrimonio único.

RF01

POST

/api/reservas/checkout

Realiza a retirada de um ativo (recurso_id, responsavel, procedimento). Bloqueia se disponivel = false.

RF02

PATCH

/api/reservas/:id/checkin

Registra a devolução do ativo, preenche data_devolucao e restaura disponivel = true.

RF03

GET

/api/reservas

Retorna o histórico completo de movimentações ativas e concluídas.

RF04

🧪 Cenários de Validação (Banca)

Cenário Regular (Ciclo Completo):

Cadastrar um novo equipamento com código de patrimônio inédito (RF01).

Realizar o check-out informando equipe responsável e procedimento (RF02).

Verificar o cartão atualizado como Em Uso e o registro ativo no histórico (RF04).

Acionar o check-in e confirmar a liberação do ativo e o preenchimento da data_devolucao (RF03).

Cenário de Conflito / Pendência:

Selecionar um ativo que já esteja em uso (data_devolucao = NULL / disponivel = false).

Tentar registrar uma nova retirada simultânea para o mesmo recurso.

Confirmar o bloqueio automático pela regra de domínio (RecursoHospitalar.reservar()) e a exibição do alerta na interface identificando o responsável atual.

Equipe e Divisão de Responsabilidades

Raj — Scrum Master / PMO & Frontend (HTML5 Semântico & CSS)

Alexandre — Banco de Dados & Seed (PostgreSQL)

Matheus — Modelagem Orientada a Objetos (TypeScript)

Davi Dantas — Backend: Recursos & Check-out

Jaciele — Backend: Check-in & Histórico

Junior Buu — Frontend: HTML5 Semântico & CSS

Junior — Frontend: Integração Assíncrona (TS + DOM)

Lucas — Frontend: Integração Assíncrona (TS + DOM), QA, Cenários de Banca & Documentação
