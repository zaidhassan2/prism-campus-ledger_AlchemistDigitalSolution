/**
 * Vercel Serverless Entry Point
 *
 * This file exports the Express app as the default export so Vercel's
 * @vercel/node runtime can treat it as a serverless function.
 * app.listen() is NOT called here — that lives only in src/server.js
 * for local development.
 */
import app from "../src/app.js";

export default app;
