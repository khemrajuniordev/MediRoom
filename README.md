# MediRoom

## Banco de dados (PostgreSQL)

### Pré-requisitos
PostgreSQL (com pgAdmin ou psql) e Node.js instalados.

### Configuração
1. **Crie o banco** `mediroom`. No pgAdmin: botão direito em Databases > Create > Database.
   Ou: `psql -U postgres -c "CREATE DATABASE mediroom;"`
2. **Crie as tabelas**: execute `db/schema.sql` no banco `mediroom`.
   Ou: `psql -U postgres -d mediroom -f db/schema.sql`
3. **Carregue os dados de exemplo**: execute `db/seed.sql`.
   Ou: `psql -U postgres -d mediroom -f db/seed.sql`
4. **Configure a conexão**: dentro de `server/`, rode `npm install`, copie
   `.env.example` para `.env` e troque `SUA_SENHA` pela senha do seu PostgreSQL.
5. **Teste**: em `server/`, rode `npx tsx src/testar-db.ts`. Deve aparecer
   "Conexão OK!" e a tabela com 4 recursos.



> Se a conexão falhar, confira a senha no `.env`, a porta (padrão 5432) e se o comando foi rodado dentro de `server/`.