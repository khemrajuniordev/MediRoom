import express from "express";
import cors from "cors";
import path from "node:path";
import authRoutes from "./routes/authRoutes";
import recursosRoutes from "./routes/recursosRoutes";
import reservasRoutes from "./routes/reservasRoutes";
import usuariosRoutes from "./routes/usuariosRoutes";
import { autenticar } from "./middleware/autenticacao";
import { aplicarSchema, criarUsuarioTIInicial } from "./db/bootstrap";
import { pool } from "./conexao";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Permite chamadas do cliente e interpreta corpos JSON das requisicoes.
app.use(cors());
app.use(express.json());

const publicDir = path.resolve(process.cwd(), process.cwd().endsWith("server") ? "../public" : "public");
app.use(express.static(publicDir));

app.use("/api/auth", authRoutes);
app.use("/api", autenticar);
app.use("/api/usuarios", usuariosRoutes);
app.use("/api", recursosRoutes);
app.use("/api/reservas", reservasRoutes);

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