// boot file (reads env, starts HTTP)
// server.ts
// Bootstraps the API: loads env, builds the Express app, and handles shutdowns.

import "dotenv/config"; // loads variables from .env into process.env
import http from "http";
import { env } from "./src/config/env";     // zod-validated env
import { buildApp } from "./src/core/app";  // wires middlewares + routers

const app = buildApp();
const server = http.createServer(app);

// Optional hardening for Node >=18 behind proxies/LBs
server.keepAliveTimeout = 65_000;
server.headersTimeout   = 67_000;

const PORT = Number(env.PORT);

server.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT} (env=${env.NODE_ENV})`);
});

// ---- Graceful shutdown & error handling ----
function shutdown(reason: string, code = 0) {
  console.log(`Shutting down: ${reason}`);
  server.close(err => {
    if (err) {
      console.error("Error during server.close:", err);
      process.exit(1);
    }
    process.exit(code);
  });
}

process.on("SIGINT",  () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (err: any) => {
  console.error("Unhandled Rejection:", err);
  // decide if you want to exit; for hackathons, log and keep running
});
process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  // safer to exit so container restarts cleanly
  shutdown("uncaughtException", 1);
});
