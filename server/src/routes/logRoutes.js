import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { logsQuerySchema } from "../validators/schemas.js";
import { listLogs } from "../controllers/logController.js";

const router = Router();

router.get("/", validate(logsQuerySchema, "query"), listLogs);

export default router;
