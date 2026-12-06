import express from "express";
import cors from "cors";
import path from "node:path";
import recursosRoutes from "./routes/recursosRoutes";
import reservasRoutes from "./routes/reservasRoutes";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Permite chamadas do cliente e interpreta corpos JSON das requisicoes.
app.use(cors());
app.use(express.json());

const publicDir = path.resolve(process.cwd(), process.cwd().endsWith("server") ? "../public" : "public");
app.use(express.static(publicDir));

// O prefixo /api e combinado com os caminhos declarados em recursosRoutes.
app.use("/api", recursosRoutes);

// Rotas de check-in e histórico de reservas (RF 4)
app.use("/api/reservas", reservasRoutes);

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});