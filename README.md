# MediRoom — Sistema de Rastreabilidade Hospitalar

Trilha Fullstack TypeScript | Projeto 06

Aplicação web para gerenciar a disponibilidade de salas cirúrgicas e controlar o empréstimo (check-out e check-in) de equipamentos médicos portáteis críticos (desfibriladores, aparelhos de ultrassom, monitores multiparamétricos, entre outros) entre equipes médicas.

## Índice

- [Visão geral e requisitos](#visão-geral-e-requisitos)
- [Arquitetura e tecnologias](#arquitetura-e-tecnologias)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Configuração local](#configuração-local)
- [Deploy: Supabase e Vercel](#deploy-supabase-e-vercel)
- [Rotas da API REST](#rotas-da-api-rest)
- [Testes automatizados](#testes-automatizados)
- [Cenários de validação (banca)](#cenários-de-validação-banca)
- [Equipe e divisão de responsabilidades](#equipe-e-divisão-de-responsabilidades)

## Visão geral e requisitos

O MediRoom resolve o gargalo de localização e disponibilidade de ativos críticos em ambientes hospitalares, garantindo rastreabilidade e bloqueio automático contra retiradas simultâneas.

- **RF01 — Cadastro de ativos:** cadastra salas cirúrgicas e equipamentos médicos com código de `patrimonio` único (`UNIQUE`) e status inicial `disponivel = true`. Também permite editar nome, patrimônio e tipo, e excluir um ativo que esteja livre e nunca tenha sido movimentado. Um ativo em uso ou com histórico não é excluído, para manter a rastreabilidade.
- **RF02 — Retirada (check-out):** registra o empréstimo exigindo `responsavel` (equipe/profissional) e `procedimento`, alterando o ativo para `disponivel = false` e bloqueando novas retiradas enquanto estiver em uso.
- **RF03 — Devolução (check-in):** registra o retorno do equipamento ou a liberação da sala, preenchendo `data_devolucao` e restaurando `disponivel = true`.
- **RF04 — Histórico de reservas:** lista movimentações ativas (`data_devolucao IS NULL`) e concluídas, com responsável, procedimento, recurso e datas.
- **Acesso:** o sistema exige login. Usuários de TI cadastram os perfis (TI, Enfermeiro(a), Médico(a)).

## Arquitetura e tecnologias

- **Backend:** Node.js, Express e TypeScript, com Programação Orientada a Objetos. As regras de negócio ficam nas classes `RecursoHospitalar` (métodos `reservar()`, `liberar()`, `atualizarCadastro()` e `garantirQuePodeSerExcluido()`) e `MovimentacaoReserva`.
- **Banco de dados:** PostgreSQL (biblioteca `pg`). Check-out e check-in rodam em transação com `SELECT ... FOR UPDATE`, e um índice único impede duas reservas ativas para o mesmo recurso.
- **Autenticação:** senhas guardadas com hash `scrypt`; sessões com token aleatório, guardado no banco apenas como hash SHA-256 e com validade de 12 horas.
- **Frontend:** HTML5 semântico (acessível com `<label for="...">`), CSS3 responsivo e TypeScript puro (DOM e `fetch`, sem recarregar a página).
- **Hospedagem:** banco PostgreSQL no Supabase e aplicação na Vercel (site estático + função serverless para a API).

## Estrutura de pastas

```
MediRoom/
├── api/
│   └── index.ts                    # Entrada da Vercel: exporta o app Express como função
├── db/
│   ├── schema.sql                  # Tabelas, chaves e restrições (idempotente)
│   └── seed.sql                    # Dados de demonstração (idempotente)
├── public/                         # Frontend servido pelo Express
│   ├── ts/
│   │   ├── api.ts                  # Comunicação com o backend (fetch)
│   │   └── main.ts                 # Manipulação do DOM e eventos
│   ├── js/                         # JavaScript compilado de ts/ (é o que o navegador carrega)
│   ├── index.html                  # Interface principal
│   ├── styles.css                  # Estilos responsivos e etiquetas de status
│   └── tsconfig.json               # Compilação de ts/ para js/
├── server/
│   ├── src/
│   │   ├── app.ts                  # App Express (rotas e arquivos estáticos), sem listen()
│   │   ├── auth/                   # Perfis e hash de senha
│   │   ├── controllers/            # Lógica de cada rota
│   │   ├── db/                     # Preparação do banco (setup e bootstrap)
│   │   ├── middleware/             # Verificação de login e de perfil TI
│   │   ├── modelos/                # Entidades OO: RecursoHospitalar e MovimentacaoReserva
│   │   ├── routes/                 # Definição das rotas da API
│   │   ├── tests/                  # Testes automatizados
│   │   ├── conexao.ts              # Pool de conexões com o PostgreSQL
│   │   ├── testar-db.ts            # Script para testar a conexão com o banco
│   │   └── server.ts               # Servidor local: prepara o banco e chama listen()
│   ├── .env.example                # Modelo de variáveis de ambiente
│   ├── package.json                # Dependências e scripts do servidor
│   └── tsconfig.json               # Configuração do TypeScript do servidor
├── tsconfig.json                   # Compilação do api/ na Vercel
├── vercel.json                     # Configuração do deploy na Vercel
└── README.md
```

## Configuração local

### Pré-requisitos

- PostgreSQL (com pgAdmin ou psql)
- Node.js 18 ou superior
- Git

### Passo a passo

1. Clone o repositório e instale as dependências do servidor:

   ```powershell
   git clone https://github.com/khemrajuniordev/MediRoom.git
   cd MediRoom
   npm --prefix server install
   ```

2. Crie o arquivo local de configuração:

   ```powershell
   Copy-Item .\server\.env.example .\server\.env
   ```

   Edite `server/.env`:
   - `DATABASE_URL`: troque `YOUR_PASSWORD` pela senha do seu PostgreSQL. Caracteres especiais da senha precisam ser codificados para URL (por exemplo, `@` vira `%40`).
   - `INITIAL_TI_PASSWORD`: senha de pelo menos 8 caracteres para o primeiro usuário de TI.

   Não compartilhe nem envie o `server/.env` para o GitHub.

3. Prepare o banco e os dados de demonstração:

   ```powershell
   npm --prefix server run db:setup
   ```

   O comando cria o banco `mediroom` (se o usuário tiver permissão), aplica o schema e os dados de exemplo. Pode ser rodado mais de uma vez sem duplicar nada.

4. Teste a conexão (opcional). Deve aparecer `Conexão OK!` e a lista de recursos:

   ```powershell
   cd server
   npx tsx src/testar-db.ts
   ```

5. Inicie o servidor:

   ```powershell
   npm --prefix server run dev
   ```

6. Acesse `http://localhost:3000` e entre com o e-mail de `INITIAL_TI_EMAIL` (padrão `ti@mediroom.local`) e a senha de `INITIAL_TI_PASSWORD`.

Se a conexão falhar, confira a senha no `.env`, a porta (padrão 5432) e se o PostgreSQL está ligado.

## Deploy: Supabase e Vercel

Em produção, o banco fica no [Supabase](https://supabase.com) (PostgreSQL gerenciado) e a aplicação na [Vercel](https://vercel.com):

- a pasta `public/` é publicada como site estático;
- as rotas `/api/*` rodam como função serverless (`api/index.ts`), com o mesmo app Express usado localmente.

Quando o `DATABASE_URL` aponta para um servidor que não é `localhost`, a conexão usa SSL automaticamente.

### 1. Criar o banco no Supabase

1. Crie um projeto no Supabase (região sugerida: South America, São Paulo) e guarde a senha do banco.
2. No botão **Connect** do projeto, copie duas URIs, trocando `[YOUR-PASSWORD]` pela senha:
   - **Session pooler** (porta 5432): para preparar o banco a partir do seu computador.
   - **Transaction pooler** (porta 6543): para a Vercel.

### 2. Criar as tabelas com o Supabase CLI (uma vez)

Faça login no Supabase CLI (abre o navegador) e rode o schema e os dados de demonstração no projeto. `<ref>` é o código do projeto, o mesmo do endereço `https://<ref>.supabase.co`:

```powershell
npx supabase login
npx supabase db query --remote=<ref> --file db/schema.sql --yes
npx supabase db query --remote=<ref> --file db/seed.sql --yes
```

O primeiro usuário de TI é criado pela tela de login: enquanto o banco não tem nenhum usuário, ela mostra **Criar o primeiro usuário de TI**. Depois disso o botão some, e novos perfis são cadastrados pela TI em **Cadastrar perfil**.

Para criar um usuário direto pelo SQL Editor do Supabase, gere o comando com a senha já em hash (ela é digitada sem aparecer e não fica salva): `npm --prefix server run usuario:sql -- <email> ["Nome"] [TI|ENFERMEIRA|MEDICO]`.

Alternativa sem o CLI: `npm --prefix server run db:setup` com `DATABASE_URL` apontando para a URI do **Session pooler**, que cria tabelas, dados e usuário de TI de uma vez.

### 3. Publicar na Vercel

1. Na Vercel, **Add New › Project** e importe este repositório do GitHub.
2. Em **Framework Preset** escolha **Other** e deixe **Root Directory** vazio (a raiz do repositório): instalação, pasta publicada e rotas vêm do `vercel.json`.
3. Em **Environment Variables**, crie `DATABASE_URL` com a URI do **Transaction pooler**.
4. Clique em **Deploy**, acesse `https://<projeto>.vercel.app` e use **Criar o primeiro usuário de TI** na tela de login.

Cada push na `main` gera um novo deploy. Os deploys de prévia (pull requests) usam as mesmas variáveis, portanto o mesmo banco.

## Rotas da API REST

Todas as rotas, exceto o login e o primeiro acesso, exigem o cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Descrição | Requisito |
|---|---|---|---|
| GET | `/api/auth/primeiro-acesso` | Informa se o sistema ainda não tem nenhum usuário (`disponivel`). | Acesso |
| POST | `/api/auth/primeiro-acesso` | Cria o primeiro usuário de TI (`nome`, `email`, `senha`) e já devolve a sessão. Responde 409 se já existir usuário. | Acesso |
| POST | `/api/auth/login` | Faz login com `email` e `senha` e devolve o token da sessão. | Acesso |
| GET | `/api/auth/me` | Retorna o usuário da sessão atual. | Acesso |
| POST | `/api/auth/logout` | Encerra a sessão atual. | Acesso |
| POST | `/api/usuarios` | Cadastra um perfil (`nome`, `email`, `perfil`, `senha`). Somente TI. | Acesso |
| GET | `/api/recursos` | Lista todos os ativos e seu status (`disponivel`). | Geral |
| POST | `/api/recursos` | Cadastra sala ou equipamento com `patrimonio` único. | RF01 |
| PUT | `/api/recursos/:id` | Edita `nome`, `patrimonio` e `tipo`. O status de uso não muda. Responde 409 se o patrimônio já existir. | RF01 |
| DELETE | `/api/recursos/:id` | Exclui o recurso. Responde 409 se ele estiver em uso ou tiver histórico de movimentações. | RF01 |
| POST | `/api/reservas/checkout` | Registra a retirada (`recurso_id`, `responsavel`, `procedimento`). Responde 409 se o recurso estiver em uso. | RF02 |
| PATCH | `/api/reservas/:id/checkin` | Registra a devolução, preenche `data_devolucao` e libera o recurso. | RF03 |
| GET | `/api/reservas?status=todas\|ativa\|concluida` | Histórico de movimentações, com filtro opcional. | RF04 |

## Testes automatizados

```powershell
npm --prefix server test
```

Os testes cobrem as classes de domínio, a edição e a exclusão de recursos, o check-out (incluindo o cenário de conflito), o check-in, o histórico e a autenticação. Eles usam um banco simulado e não alteram os dados reais.

## Cenários de validação (banca)

### Cenário regular (ciclo completo)

1. Cadastrar um novo equipamento com código de patrimônio inédito (RF01).
2. Fazer o check-out informando equipe responsável e procedimento (RF02).
3. Verificar o recurso como **Em uso** e o registro ativo no histórico (RF04).
4. Fazer o check-in e confirmar a liberação do recurso e o preenchimento da data de devolução (RF03).

### Cenário de conflito

1. Selecionar um recurso que já esteja em uso (nos dados de exemplo, o **Ultrassom Portátil**).
2. Tentar registrar uma nova retirada para o mesmo recurso.
3. Confirmar o bloqueio: o construtor de `MovimentacaoReserva` chama `RecursoHospitalar.reservar()`, que recusa o recurso em uso. A API responde 409 e a interface mostra quem está com o recurso.

## Equipe e divisão de responsabilidades

- **Khemraj Singh Ramesar Junior** — Scrum Master / PMO e Frontend (HTML5 semântico e CSS)
- **Alexandre Loiola dos Santos** — Banco de dados e seed (PostgreSQL)
- **Matheus Selis Salustiano** — Modelagem orientada a objetos (TypeScript)
- **Davi Dantas de Lima** — Backend: recursos e check-out
- **Jaciele Freitas Guillen** — Backend: check-in e histórico
- **José Bulhões Gomes Júnior** — Frontend: HTML5 semântico e CSS
- **Lucas Rossi Mendonça** — Frontend: integração assíncrona (TS + DOM), QA, cenários de banca e documentação
