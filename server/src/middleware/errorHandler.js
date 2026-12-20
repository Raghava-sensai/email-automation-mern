import { ZodError } from "zod";
import mongoose from "mongoose";
import { env } from "../config/env.js";

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    ok: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let details = err.details || undefined;

  if (err instanceof ZodError) {
    statusCode = 400;
    message = "Validation failed";
    details = err.errors.map((e) => ({
      path: e.path.join("."),
      message: e.message
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = "Database validation failed";
    details = Object.values(err.errors).map((e) => ({
      path: e.path,
      message: e.message
    }));
  } else if (err?.code === 11000) {
    statusCode = 409;
    const dupFields = Object.keys(err.keyValue || {});
    message = dupFields.length
      ? `Duplicate value for ${dupFields.join(", ")}: "${err.keyValue[dupFields[0]]}" already exists`
      : "Resource already exists";
  } else if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    statusCode = 400;
    message = "Malformed JSON in request body";
  }

  const payload = {
    ok: false,
    message,
    ...(details ? { details } : {}),
    ...(env.NODE_ENV === "development" && statusCode >= 500 ? { stack: err.stack } : {})
  };

  if (statusCode >= 500 && env.NODE_ENV !== "test") {
    console.error("[ServerError]", err);
  }

  res.status(statusCode).json(payload);
};
