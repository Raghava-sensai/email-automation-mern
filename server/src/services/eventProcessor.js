import { Trigger } from "../models/Trigger.js";
import { DeliveryLog } from "../models/DeliveryLog.js";
import { renderTemplate } from "./templateRenderer.js";
import { evaluateCondition } from "./conditionEngine.js";
import { sendEmail } from "./emailService.js";

export const processEvent = async ({ eventName, metadata }) => {
  const recipientEmail = metadata.email;
  const triggers = await Trigger.find({ eventName }).populate("templateId");

  if (triggers.length === 0) {
    return {
      eventName,
      recipientEmail,
      matchedCount: 0,
      results: []
    };
  }

  const results = [];

  for (const trigger of triggers) {
    const start = Date.now();

    if (!trigger.isActive) {
      const log = await DeliveryLog.create({
        triggerId: trigger._id,
        templateId: trigger.templateId?._id || null,
        eventName,
        recipientEmail,
        status: "skipped",
        renderedSubject: "",
        previewUrl: null,
        payloadSnapshot: metadata,
        errorMessage: "Trigger is inactive",
        durationMs: Date.now() - start
      });
      results.push({
        triggerId: trigger._id,
        triggerName: trigger.name,
        status: log.status,
        previewUrl: null,
        reason: log.errorMessage,
        logId: log._id
      });
      continue;
    }

    const template = trigger.templateId;
    if (!template) {
      const log = await DeliveryLog.create({
        triggerId: trigger._id,
        templateId: null,
        eventName,
        recipientEmail,
        status: "failed",
        renderedSubject: "",
        previewUrl: null,
        payloadSnapshot: metadata,
        errorMessage: "Linked template no longer exists",
        durationMs: Date.now() - start
      });
      results.push({
        triggerId: trigger._id,
        triggerName: trigger.name,
        status: log.status,
        previewUrl: null,
        reason: log.errorMessage,
        logId: log._id
      });
      continue;
    }

    const conditionResult = evaluateCondition(trigger.condition, metadata);
    if (!conditionResult.matched) {
      const log = await DeliveryLog.create({
        triggerId: trigger._id,
        templateId: template._id,
        eventName,
        recipientEmail,
        status: "skipped",
        renderedSubject: "",
        previewUrl: null,
        payloadSnapshot: metadata,
        errorMessage: conditionResult.reason,
        durationMs: Date.now() - start
      });
      results.push({
        triggerId: trigger._id,
        triggerName: trigger.name,
        templateName: template.name,
        status: log.status,
        previewUrl: null,
        reason: log.errorMessage,
        logId: log._id
      });
      continue;
    }

    const { subject, html, missingVariables } = renderTemplate(template, metadata);

    try {
      const sendResult = await sendEmail({
        to: recipientEmail,
        subject,
        html
      });

      const log = await DeliveryLog.create({
        triggerId: trigger._id,
        templateId: template._id,
        eventName,
        recipientEmail,
        status: "sent",
        renderedSubject: subject,
        previewUrl: sendResult.previewUrl,
        payloadSnapshot: metadata,
        errorMessage: null,
        durationMs: Date.now() - start
      });

      results.push({
        triggerId: trigger._id,
        triggerName: trigger.name,
        templateName: template.name,
        status: log.status,
        renderedSubject: subject,
        previewUrl: sendResult.previewUrl,
        missingVariables,
        logId: log._id,
        durationMs: log.durationMs
      });
    } catch (err) {
      const log = await DeliveryLog.create({
        triggerId: trigger._id,
        templateId: template._id,
        eventName,
        recipientEmail,
        status: "failed",
        renderedSubject: subject,
        previewUrl: null,
        payloadSnapshot: metadata,
        errorMessage: err.message || "SMTP delivery failed",
        durationMs: Date.now() - start
      });

      results.push({
        triggerId: trigger._id,
        triggerName: trigger.name,
        templateName: template.name,
        status: log.status,
        previewUrl: null,
        reason: log.errorMessage,
        logId: log._id,
        durationMs: log.durationMs
      });
    }
  }

  return {
    eventName,
    recipientEmail,
    matchedCount: triggers.length,
    results
  };
};
