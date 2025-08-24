// src/modules/extract/extract.controller.ts
// Purpose: HTTP-facing handler for profile extraction.
// Validates input, calls the service, and returns { profile }.

import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { buildProfileFromSession } from "./extract.service";

const Body = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
});

export async function postExtract(req: Request, res: Response, next: NextFunction) {
  try {
    const { sessionId } = Body.parse(req.body);
    const profile = await buildProfileFromSession(sessionId, { persist: true });
    return res.json({ profile });
  } catch (err) {
    return next(err);
  }
}
