import { Router } from "express";
import { validate } from "../middleware/validate.js";
import {
  createTriggerSchema,
  updateTriggerSchema,
  idParamSchema
} from "../validators/schemas.js";
import {
  listTriggers,
  createTrigger,
  updateTrigger,
  deleteTrigger
} from "../controllers/triggerController.js";

const router = Router();

router.get("/", listTriggers);
router.post("/", validate(createTriggerSchema), createTrigger);
router.patch("/:id", validate(idParamSchema, "params"), validate(updateTriggerSchema), updateTrigger);
router.delete("/:id", validate(idParamSchema, "params"), deleteTrigger);

export default router;
