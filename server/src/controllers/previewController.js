import { Template } from "../models/Template.js";
import { renderTemplate } from "../services/templateRenderer.js";
import { AppError } from "../utils/AppError.js";

export const previewEmail = async (req, res, next) => {
  try {
    const { templateId, metadata } = req.body;
    const template = await Template.findById(templateId);
    if (!template) {
      return next(new AppError("Template not found", 404));
    }

    const rendered = renderTemplate(template, metadata);
    res.json({
      ok: true,
      data: {
        templateId: template._id,
        templateName: template.name,
        renderedSubject: rendered.subject,
        renderedHtml: rendered.html,
        variables: template.variables,
        missingVariables: rendered.missingVariables
      }
    });
  } catch (err) {
    next(err);
  }
};
