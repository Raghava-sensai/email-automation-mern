import { Template } from "../models/Template.js";
import { Trigger } from "../models/Trigger.js";
import { AppError } from "../utils/AppError.js";

export const listTemplates = async (_req, res, next) => {
  try {
    const templates = await Template.find().sort({ createdAt: -1 });
    res.json({ ok: true, data: templates });
  } catch (err) {
    next(err);
  }
};

export const createTemplate = async (req, res, next) => {
  try {
    const template = await Template.create(req.body);
    res.status(201).json({ ok: true, data: template });
  } catch (err) {
    next(err);
  }
};

export const updateTemplate = async (req, res, next) => {
  try {
    const template = await Template.findById(req.params.id);
    if (!template) {
      return next(new AppError("Template not found", 404));
    }

    if (req.body.name !== undefined) template.name = req.body.name;
    if (req.body.subject !== undefined) template.subject = req.body.subject;
    if (req.body.htmlBody !== undefined) template.htmlBody = req.body.htmlBody;

    await template.save();
    res.json({ ok: true, data: template });
  } catch (err) {
    next(err);
  }
};

export const deleteTemplate = async (req, res, next) => {
  try {
    const template = await Template.findById(req.params.id);
    if (!template) {
      return next(new AppError("Template not found", 404));
    }

    const referencingTriggers = await Trigger.find({ templateId: template._id }).select("name");
    if (referencingTriggers.length > 0) {
      const names = referencingTriggers.map((t) => t.name).join(", ");
      return next(
        new AppError(
          `Cannot delete template "${template.name}" because it is used by trigger(s): ${names}`,
          409
        )
      );
    }

    await template.deleteOne();
    res.json({ ok: true, message: "Template deleted", data: { id: template._id } });
  } catch (err) {
    next(err);
  }
};
