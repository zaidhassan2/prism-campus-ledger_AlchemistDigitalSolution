import { z } from "zod";
import { AppError } from "../utils/appError.js";

/**
 * Reusable Zod validation middleware for Express routes.
 * Validates request body, query parameters, and URL route parameters.
 *
 * @param {z.ZodSchema} schema - Zod schema (can have body, query, and/or params objects)
 */
export const validate = (schema) => (req, res, next) => {
  try {
    const dataToValidate = {};
    if (schema.shape?.body) dataToValidate.body = req.body;
    if (schema.shape?.query) dataToValidate.query = req.query;
    if (schema.shape?.params) dataToValidate.params = req.params;

    // If the schema itself doesn't use nested shape { body, query, params }, assume it validates body
    const target =
      schema.shape?.body || schema.shape?.query || schema.shape?.params ? dataToValidate : req.body;

    const parsed = schema.parse(target);

    if (schema.shape?.body || schema.shape?.query || schema.shape?.params) {
      if (parsed.body !== undefined) req.body = parsed.body;
      if (parsed.query !== undefined) req.query = parsed.query;
      if (parsed.params !== undefined) req.params = parsed.params;
    } else {
      req.body = parsed;
    }

    next();
  } catch (err) {
    if (err instanceof z.ZodError) {
      const fieldErrors = {};
      err.issues.forEach((issue) => {
        const path = issue.path.join(".");
        fieldErrors[path] = issue.message;
      });
      return next(new AppError("Validation failed", 400, "VALIDATION_ERROR", fieldErrors));
    }
    next(err);
  }
};
