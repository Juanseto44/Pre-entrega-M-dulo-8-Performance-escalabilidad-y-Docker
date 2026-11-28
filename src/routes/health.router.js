import { Router } from "express";
import { getHealth } from "../controllers/health.controller.js";

// Las rutas solo conectan un path con el método del Controller
const router = Router();

router.get("/", getHealth);

export default router;
