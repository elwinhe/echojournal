// src/modules/match/match.controller.ts
// Purpose: HTTP-facing handler for therapist recommendations (POST /match).

import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { getTherapistMatches } from "./match.service";
import type { AttributeProfile } from "../profiles/profile.model";

const Body = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  profile: z.any().optional(), // will be validated/used by service if provided
});

export async function postMatch(req: Request, res: Response, next: NextFunction) {
  try {
    const { sessionId, profile } = Body.parse(req.body) as {
      sessionId: string;
      profile?: AttributeProfile;
    };
    const result = await getTherapistMatches(sessionId, profile);
    // Matches contract: { matches: TherapistMatch[], usedProfile: AttributeProfile }
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
