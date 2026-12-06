import { Router } from "express";
import { login, logout, sessaoAtual } from "../controllers/authController";
import { autenticar } from "../middleware/autenticacao";

const router = Router();

router.post("/login", login);
router.get("/me", autenticar, sessaoAtual);
router.post("/logout", autenticar, logout);

export default router;
