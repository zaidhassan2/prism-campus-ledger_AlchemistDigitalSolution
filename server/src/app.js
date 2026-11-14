import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { generalLimiter } from "./middleware/rateLimit.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { AppError } from "./utils/appError.js";

// Import feature route modules
import authRoutes from "./modules/auth/routes.js";
import studentsRoutes from "./modules/students/routes.js";
import vouchersRoutes from "./modules/vouchers/routes.js";
import paymentsRoutes from "./modules/payments/routes.js";
import dashboardRoutes from "./modules/dashboard/routes.js";

export const app = express();

// Trust the first proxy hop (required for express-rate-limit on Vercel/reverse proxies)
app.set("trust proxy", 1);

// Security Headers
app.use(helmet());

// Cross-Origin Resource Sharing
const allowedOrigins = (env.CLIENT_ORIGIN || "http://localhost:3000,http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, server-to-server) or matching allowed list
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked request from origin: ${origin}`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

// Handle OPTIONS preflight for all routes before any other middleware
app.options("*", cors(corsOptions));
app.use(cors(corsOptions));

// Structured Request Logging
if (env.NODE_ENV !== "test") {
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
}

// Request Body Parsing (with explicit size limits)
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Rate Limiting on all API requests
app.use("/api/", generalLimiter);

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    env: env.NODE_ENV,
    service: "feedesk-backend",
  });
});

// Mount Feature Modules under /api/v1
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/students", studentsRoutes);
app.use("/api/v1/vouchers", vouchersRoutes);
app.use("/api/v1/payments", paymentsRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/reports", dashboardRoutes); // Alias for /reports/summary

// 404 Route Handler
app.use((req, res, next) => {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
});

// Central Error Handler
app.use(errorHandler);

export default app;
