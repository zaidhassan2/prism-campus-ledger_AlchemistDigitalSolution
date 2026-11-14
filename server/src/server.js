import { app } from "./app.js";
import { env } from "./config/env.js";

// Only start the HTTP server when running locally (not on Vercel serverless)
if (process.env.VERCEL !== "1") {
  const PORT = env.PORT || 5000;

  const server = app.listen(PORT, () => {
    console.log(`FeeDesk Backend running in ${env.NODE_ENV} mode on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log(`API endpoints: http://localhost:${PORT}/api/v1`);
  });

  const shutdown = (signal) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(() => {
      console.log("Process terminated.");
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
