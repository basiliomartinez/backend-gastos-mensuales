import { Router } from "express";
import verificarJWT from "../middlewares/verificarJWT.js";

import {
  registrarSuscripcion,
  eliminarSuscripcion,
} from "../controllers/notificaciones.controllers.js";

const router = Router();

router.post("/suscripcion", verificarJWT, registrarSuscripcion);

router.delete("/suscripcion", verificarJWT, eliminarSuscripcion);

export default router;