import { z } from "zod";

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const objectIdSchema = z
  .string()
  .regex(objectIdRegex, "Invalid MongoDB ObjectId");

export const idParamSchema = z.object({
  id: objectIdSchema
});

export const createTemplateSchema = z.object({
  name: z.string().trim().min(1, "Template name is required").max(120),
  subject: z.string().trim().min(1, "Subject is required").max(250),
  htmlBody: z.string().min(1, "HTML body is required")
});

export const updateTemplateSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    subject: z.string().trim().min(1).max(250).optional(),
    htmlBody: z.string().min(1).optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update"
  });

const conditionSchema = z.object({
  field: z.string().trim().min(1, "Condition field is required"),
  operator: z.enum(["eq", "neq", "lt", "gt"]),
  value: z.union([z.string(), z.number(), z.boolean()])
});

export const createTriggerSchema = z.object({
  name: z.string().trim().min(1, "Trigger name is required").max(120),
  eventName: z.string().trim().min(1, "Event name is required").max(120),
  templateId: objectIdSchema,
  isActive: z.boolean().optional().default(true),
  condition: conditionSchema.nullable().optional().default(null)
});

export const updateTriggerSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    eventName: z.string().trim().min(1).max(120).optional(),
    templateId: objectIdSchema.optional(),
    isActive: z.boolean().optional(),
    condition: conditionSchema.nullable().optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update"
  });

export const previewSchema = z.object({
  templateId: objectIdSchema,
  metadata: z.record(z.unknown()).optional().default({})
});

export const eventSchema = z.object({
  eventName: z.string().trim().min(1, "eventName is required"),
  metadata: z
    .object({
      email: z.string().trim().email("metadata.email must be a valid email address")
    })
    .passthrough()
});

export const logsQuerySchema = z.object({
  status: z.enum(["sent", "failed", "skipped"]).optional(),
  eventName: z.string().trim().optional(),
  email: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20)
});
