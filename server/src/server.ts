import app from "./app";
import { aplicarSchema, criarUsuarioTIInicial } from "./db/bootstrap";
import { pool } from "./conexao";

const PORT = Number(process.env.PORT) || 3000;

async function iniciarServidor(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    throw new Error("Configure DATABASE_URL no server/.env.");
  }

  await aplicarSchema();
  await criarUsuarioTIInicial();
  app.listen(PORT, () => {
    console.log(`Servidor MediRoom rodando em http://localhost:${PORT}`);
  });
}

iniciarServidor().catch(async (erro: unknown) => {
  console.error("Não foi possível iniciar o servidor MediRoom:", erro);
  await pool.end();
  process.exitCode = 1;
});
