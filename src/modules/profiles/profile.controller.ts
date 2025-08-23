// src/modules/profiles/profile.controller.ts
import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { AttributeProfileSchema } from "./profile.model";
import { getCurrentProfile, upsertProfile } from "./profile.service";

const GetQuery = z.object({ sessionId: z.string().min(1) });
const PostBody = z.object({
  sessionId: z.string().min(1),
  patch: AttributeProfileSchema.default({}),
  replace: z.boolean().optional().default(false),
});

export async function getProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const { sessionId } = GetQuery.parse(req.query);
    const profile = getCurrentProfile(sessionId);
    return res.json({ profile });
  } catch (e) { 
    return next(e); 
  }
}

export async function upsertProfileHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { sessionId, patch, replace } = PostBody.parse(req.body);
    const result = upsertProfile(sessionId, patch, { replace });
    return res.json(result);
  } catch (e) { 
    return next(e); 
  }
}
