import express from "express";
import cors from "cors";
import recursosRoutes from "./routes/recursosRoutes";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Permite chamadas do cliente e interpreta corpos JSON das requisicoes.
app.use(cors());
app.use(express.json());

// O prefixo /api e combinado com os caminhos declarados em recursosRoutes.
app.use("/api", recursosRoutes);

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
