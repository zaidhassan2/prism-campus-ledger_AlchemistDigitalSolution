import { supabaseAuth } from "../config/supabase.js";
import { AppError } from "../utils/appError.js";

/**
 * Middleware to authenticate requests via Supabase Auth JWT.
 * Reads Authorization header (Bearer <token>) and validates it.
 * Populates req.user with the authenticated teacher/user.
 */
export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(
      AppError.unauthorized("Missing or invalid Authorization header", "UNAUTHENTICATED"),
    );
  }

  const token = authHeader.split(" ")[1];

  try {
    const {
      data: { user },
      error,
    } = await supabaseAuth.auth.getUser(token);

    if (error || !user) {
      return next(
        AppError.unauthorized(
          error?.message || "Invalid or expired session token",
          "UNAUTHENTICATED",
        ),
      );
    }

    req.user = user;
    next();
  } catch (err) {
    next(AppError.unauthorized("Token verification failed", "UNAUTHENTICATED"));
  }
};
