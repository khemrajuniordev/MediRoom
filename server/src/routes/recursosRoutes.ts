import { Router } from "express";
import {
    cadastrarRecurso,
    checkout,
    listarRecursos,
} from "../controllers/checkoutController";

const router = Router();

// Com o prefixo montado no server.ts, estes caminhos viram
// GET /api/recursos e POST /api/recursos.
router.get("/recursos", listarRecursos);
router.post("/recursos", cadastrarRecurso);

// POST /api/reservas/checkout inicia a retirada de um recurso.
router.post("/reservas/checkout", checkout);

export default router;
