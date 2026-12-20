import { ZodError } from "zod";
import { AppError } from "../utils/AppError.js";

export const validate = (schema, source = "body") => (req, _res, next) => {
  try {
    req[source] = schema.parse(req[source]);
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      const fields = err.errors.map((e) => ({
        path: e.path.join(".") || source,
        message: e.message
      }));
      return next(new AppError("Validation failed", 400, fields));
    }
    return next(err);
  }
};
