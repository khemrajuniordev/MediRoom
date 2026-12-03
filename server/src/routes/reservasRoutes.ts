import { Router } from "express";
import { realizarCheckinHttp } from "../controllers/checkinController";
import { listarReservas } from "../controllers/historicoReservasController";

const router = Router();

// Lista movimentações de reservas ativas e concluídas (GET /api/reservas)
router.get("/", listarReservas);

// Realiza o check-in de uma reserva e libera o recurso (PATCH /api/reservas/:id/checkin)
router.patch("/:id/checkin", realizarCheckinHttp);

export default router;