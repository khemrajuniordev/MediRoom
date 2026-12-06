import { Router } from "express";
import { criarUsuario } from "../controllers/usuariosController";
import { exigirTI } from "../middleware/autenticacao";

const router = Router();

router.post("/", exigirTI, criarUsuario);

export default router;
