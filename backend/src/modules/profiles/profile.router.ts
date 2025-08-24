import { Router } from "express";
import { getProfile, upsertProfileHandler } from "./profile.controller";

export const router = Router();

router.get("/", getProfile);          // GET  /profile?sessionId=...
router.post("/", upsertProfileHandler); // POST /profile { sessionId, patch, replace? }

export default router;