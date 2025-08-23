// Extract routes
import { Router } from "express";
import { z } from "zod";
import { transcript } from "../sessions/session.store";
import { extractProfile } from "../../infra/llm/openai.client";
import { setCurrentProfile } from "../profiles/profile.service";

export const router = Router();
const Body = z.object({ sessionId: z.string() });

router.post("/", async (req, res, next) => {
  try {
    const { sessionId } = Body.parse(req.body);
    const prof = await extractProfile(transcript(sessionId));
    setCurrentProfile(sessionId, prof);
    res.json({ profile: prof });
  } catch (e) { next(e); }
});
