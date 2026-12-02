import express from "express";
import cors from "cors";
import recursosRoutes from "./routes/recursosRoutes";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

// As rotas deste router recebem o prefixo /api.
app.use("/api", recursosRoutes);

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
