// src/modules/insights/insights.controller.ts
// Purpose: HTTP-facing handler for session insights + mood analysis.

import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { getSessionInsights } from "./insights.service";

const Query = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  // accepts ?refresh=false/true or boolean; default true
  refresh: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform(v => {
      if (typeof v === "boolean") return v;
      if (typeof v === "string") return v.toLowerCase() !== "false";
      return true;
    }),
});

export async function getInsights(req: Request, res: Response, next: NextFunction) {
  try {
    const { sessionId, refresh } = Query.parse(req.query);
    const result = await getSessionInsights(String(sessionId), { refresh: refresh as boolean });
    return res.json(result); // { insights, usedProfile, freshProfile? }
  } catch (err) {
    return next(err);
  }
}
