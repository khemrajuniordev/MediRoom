# MediRoom

Aplicação de rastreabilidade de recursos hospitalares com interface web, API Express e PostgreSQL.

## Configuração local

1. Instale e inicie o PostgreSQL.
2. Crie o arquivo local de configuração e edite os valores:

   ```powershell
   Copy-Item .\server\.env.example .\server\.env
   ```

   Configure `DATABASE_URL` com as credenciais do PostgreSQL e `INITIAL_TI_PASSWORD` com uma senha de pelo menos 8 caracteres. Codifique caracteres especiais da senha conforme a codificação de URL. Não compartilhe nem versione `server/.env`.
3. Prepare o banco e os dados de demonstração:

   ```powershell
   npm --prefix server run db:setup
   ```

   O usuário do banco precisa ter permissão para criar o banco `mediroom`. O schema e os dados de demonstração são aplicados de forma idempotente.
4. Inicie o servidor:

   ```powershell
   npm --prefix server run dev
   ```

   Acesse `http://localhost:3000`. As credenciais do usuário inicial TI são o e-mail definido em `INITIAL_TI_EMAIL` (por padrão `ti@mediroom.local`) e a senha definida em `INITIAL_TI_PASSWORD`.

O servidor aplica o schema idempotente ao iniciar. Contas antigas salvas no `localStorage` da versão anterior não são importadas automaticamente; recrie-as pela sessão TI.