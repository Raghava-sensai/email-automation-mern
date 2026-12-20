import { Router } from "express";
import { validate } from "../middleware/validate.js";
import {
  createTemplateSchema,
  updateTemplateSchema,
  idParamSchema
} from "../validators/schemas.js";
import {
  listTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate
} from "../controllers/templateController.js";

const router = Router();

router.get("/", listTemplates);
router.post("/", validate(createTemplateSchema), createTemplate);
router.put("/:id", validate(idParamSchema, "params"), validate(updateTemplateSchema), updateTemplate);
router.delete("/:id", validate(idParamSchema, "params"), deleteTemplate);

export default router;
