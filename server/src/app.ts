import express from "express";
import cors from "cors";
import path from "node:path";
import authRoutes from "./routes/authRoutes";
import recursosRoutes from "./routes/recursosRoutes";
import reservasRoutes from "./routes/reservasRoutes";
import usuariosRoutes from "./routes/usuariosRoutes";
import { autenticar } from "./middleware/autenticacao";

// O app Express fica separado do listen():
// - localmente, o server.ts prepara o banco e chama listen();
// - na Vercel, o api/index.ts exporta este app como função serverless.
const app = express();

// Permite chamadas do cliente e interpreta corpos JSON das requisicoes.
app.use(cors());
app.use(express.json());

// Localmente o Express também serve a interface. Na Vercel a pasta public/
// é publicada direto pela CDN e só as rotas /api chegam aqui.
const publicDir = path.resolve(process.cwd(), process.cwd().endsWith("server") ? "../public" : "public");
app.use(express.static(publicDir));

app.use("/api/auth", authRoutes);
app.use("/api", autenticar);
app.use("/api/usuarios", usuariosRoutes);
app.use("/api", recursosRoutes);
app.use("/api/reservas", reservasRoutes);

export default app;
