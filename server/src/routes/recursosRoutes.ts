import { Router } from "express";
import {
    cadastrarRecurso,
    checkout,
    editarRecurso,
    excluirRecurso,
    listarRecursos,
} from "../controllers/checkoutController";

const router = Router();

// Com o prefixo montado no server.ts, estes caminhos viram
// GET /api/recursos, POST /api/recursos, PUT /api/recursos/:id e DELETE /api/recursos/:id.
router.get("/recursos", listarRecursos);
router.post("/recursos", cadastrarRecurso);
router.put("/recursos/:id", editarRecurso);
router.delete("/recursos/:id", excluirRecurso);

// POST /api/reservas/checkout inicia a retirada de um recurso.
router.post("/reservas/checkout", checkout);

export default router;
