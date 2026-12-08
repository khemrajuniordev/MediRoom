import { Router } from "express";
import {
  login,
  logout,
  primeiroAcesso,
  sessaoAtual,
  statusPrimeiroAcesso,
} from "../controllers/authController";
import { autenticar } from "../middleware/autenticacao";

const router = Router();

router.post("/login", login);
router.get("/me", autenticar, sessaoAtual);
router.post("/logout", autenticar, logout);

// Primeiro acesso: só funciona enquanto não existir nenhum usuário.
router.get("/primeiro-acesso", statusPrimeiroAcesso);
router.post("/primeiro-acesso", primeiroAcesso);

export default router;
