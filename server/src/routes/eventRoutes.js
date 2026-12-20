import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { eventSchema } from "../validators/schemas.js";
import { fireEvent } from "../controllers/eventController.js";

const router = Router();

router.post("/", validate(eventSchema), fireEvent);

export default router;
