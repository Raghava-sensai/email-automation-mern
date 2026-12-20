import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { previewSchema } from "../validators/schemas.js";
import { previewEmail } from "../controllers/previewController.js";

const router = Router();

router.post("/", validate(previewSchema), previewEmail);

export default router;
