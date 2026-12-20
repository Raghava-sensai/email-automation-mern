import { Router } from "express";
import { getHealth, getSmtpHealth } from "../controllers/healthController.js";
import templateRoutes from "./templateRoutes.js";
import triggerRoutes from "./triggerRoutes.js";
import previewRoutes from "./previewRoutes.js";
import eventRoutes from "./eventRoutes.js";
import logRoutes from "./logRoutes.js";
import statsRoutes from "./statsRoutes.js";

const router = Router();

router.get("/health", getHealth);
router.get("/health/smtp", getSmtpHealth);
router.use("/templates", templateRoutes);
router.use("/triggers", triggerRoutes);
router.use("/preview", previewRoutes);
router.use("/events", eventRoutes);
router.use("/logs", logRoutes);
router.use("/stats", statsRoutes);

export default router;
