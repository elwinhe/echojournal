// Express app (middlewares, routers)
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { errorMiddleware } from "./errors";
import { router as chatRouter } from "../modules/chat/chat.router";
import { router as extractRouter } from "../modules/extract/extract.router";
import { router as matchRouter } from "../modules/match/match.router";
import { router as insightsRouter } from "../modules/insights/insights.router";
import { router as checkinRouter } from "../modules/checkin/checkin.router";
import { router as profileRouter } from "../modules/profiles/profile.router";

export function buildApp() {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(rateLimit({ windowMs: 60_000, max: 60 }));

  app.get("/healthz", (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

  app.use("/chat", chatRouter);
  app.use("/extract", extractRouter);
  app.use("/match", matchRouter);
  app.use("/insights", insightsRouter);
  app.use("/checkin", checkinRouter);
  app.use("/profile", profileRouter);
  app.use(errorMiddleware);
  return app;
}
