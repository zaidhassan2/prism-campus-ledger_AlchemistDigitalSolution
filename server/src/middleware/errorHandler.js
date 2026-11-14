import { AppError } from "../utils/appError.js";

/**
 * Central error handling middleware.
 * Ensures uniform error response structure:
 * { success: false, error: { code, message, details? } }
 * Never leaks stack traces or sensitive internal database details to clients.
 */
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || 500;
  let code = err.code || "INTERNAL_ERROR";
  let message = err.message || "An unexpected error occurred";
  let details = err.details || undefined;

  // Handle PostgreSQL / Supabase specific codes
  if (err.code === "23505") {
    // Unique violation
    statusCode = 409;
    code = "CONFLICT";
    message = "A record with this identifier already exists.";
  } else if (err.code === "23503") {
    // Foreign key violation
    statusCode = 422;
    code = "FOREIGN_KEY_VIOLATION";
    message = "Referenced entity does not exist or has dependent records.";
  } else if (err.code === "P0002") {
    // No data found in PL/pgSQL
    statusCode = 404;
    code = "NOT_FOUND";
  } else if (err.code === "22003" || err.code === "22023") {
    // Numeric value out of range or data exception
    statusCode = 422;
    code = "UNPROCESSABLE_ENTITY";
  }

  // Hide 500 unexpected details in production
  if (statusCode === 500 && process.env.NODE_ENV === "production") {
    message = "An unexpected internal server error occurred. Please try again later.";
  }

  // Structured logging for debugging
  if (statusCode >= 500) {
    console.error(
      `[${new Date().toISOString()}] 500 Error at ${req.method} ${req.originalUrl}:`,
      err,
    );
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
};
