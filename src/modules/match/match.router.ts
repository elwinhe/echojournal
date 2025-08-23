import { Router } from "express";
import data from "../../../data/therapists.json";
import { getCurrentProfile } from "../profiles/profile.service";
import { scoreTherapist } from "./match.service";
import { z } from "zod";

export const router = Router();
const Body = z.object({ sessionId: z.string(), profile: z.any().optional() });

router.post("/", (req, res, next) => {
  try {
    const { sessionId, profile } = Body.parse(req.body);
    const used = profile || getCurrentProfile(sessionId);
    const ranked = (data.therapists as any[]).map(t => ({ t, ...scoreTherapist(used, t) }))
      .sort((a,b) => b.score - a.score)
      .slice(0,3)
      .map(({t, score, reasons}) => ({ id:t.id, name:t.name, score, reasons, approaches:t.approaches, availability:t.availability }));
    res.json({ matches: ranked, usedProfile: used });
  } catch (e) { next(e); }
});
