import { Router } from "express";
import {
    cadastrarRecurso,
    checkout,
    listarRecursos,
} from "../controllers/checkoutController";

const router = Router();

// Recursos
router.get("/recursos", listarRecursos);
router.post("/recursos", cadastrarRecurso);

// Movimentacao de retirada
router.post("/reservas/checkout", checkout);

export default router;
