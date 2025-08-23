// src/modules/match/match.service.ts
// Purpose: Rank therapists for a user profile and return the top matches.

import type { AttributeProfile } from "../profiles/profile.model";
import { getCurrentProfile } from "../profiles/profile.service";
import rawTherapists from "../../../data/therapists.json";
import { Therapist, TherapistSchema } from "./therapist.model";

// If you want runtime validation (recommended for safer demos):
const THERAPISTS: Therapist[] = (rawTherapists as unknown[]).map((t, i) => {
  try { return TherapistSchema.parse(t); }
  catch (e) { throw new Error(`Invalid therapist at index ${i}: ${String(e)}`); }
});

// If you prefer speed over validation, comment the block above and use:
// const THERAPISTS: Therapist[] = rawTherapists as Therapist[];

export type TherapistMatch = {
  id: string;
  name: string;
  score: number;           // 0..1-ish
  reasons: string[];       // human-readable “why”
  approaches: string[];
  availability: string;
};

const WEIGHTS = { concerns: 0.45, style: 0.25, logistics: 0.20, budget: 0.10 };
const TOP_K = 3;

// ------------- public API -------------
export async function getTherapistMatches(
  sessionId: string,
  profileOverride?: AttributeProfile
): Promise<{ matches: TherapistMatch[]; usedProfile: AttributeProfile }> {
  const usedProfile: AttributeProfile = profileOverride ?? getCurrentProfile(sessionId) ?? {};

  const ranked = THERAPISTS.map(t => {
    const { score, reasons } = scoreTherapist(usedProfile, t);
    return {
      id: t.id,
      name: t.name,
      score,
      reasons,
      approaches: t.approaches,
      availability: t.availability,
    } as TherapistMatch;
  })
  .sort((a, b) => b.score - a.score)
  .slice(0, TOP_K);

  return { matches: ranked, usedProfile };
}

// ------------- scoring utilities -------------
function boolScore(a?: boolean, b?: boolean) {
  return a === undefined || b === undefined ? 0 : a === b ? 1 : 0;
}

function overlap(a: string[] = [], b: string[] = []) {
  const s = new Set(a.map(x => x.toLowerCase()));
  let c = 0;
  for (const x of b) if (s.has(x.toLowerCase())) c++;
  return a.length + b.length ? c / Math.sqrt((a.length || 1) * (b.length || 1)) : 0;
}

function availScore(u?: string, t?: string) {
  if (!u || !t) return 0;
  const U = u.toLowerCase(), T = t.toLowerCase();
  return U.includes(T) || T.includes(U) ? 1 : 0;
}

function budgetScore(u?: string, t?: string) {
  return !u || !t ? 0 : u === t ? 1 : 0;
}

function scoreTherapist(u: AttributeProfile, t: Therapist) {
  const sConcerns = overlap(u.concerns, t.concerns);
  const sStyle =
    0.6 * boolScore(u.style?.structured, t.style.structured) +
    0.4 * boolScore(u.style?.coachingTone, t.style.coachingTone);
  const sLog = availScore(u.availability, t.availability);
  const sBud = budgetScore(u.budget, t.budget);

  const total =
    WEIGHTS.concerns * sConcerns +
    WEIGHTS.style * sStyle +
    WEIGHTS.logistics * sLog +
    WEIGHTS.budget * sBud;

  const reasons: string[] = [];
  if (sConcerns > 0) reasons.push("concern overlap");
  if (sStyle >= 0.8) reasons.push("style match (structured/coaching)");
  else if (sStyle > 0) reasons.push("partial style match");
  if (sLog > 0) reasons.push("availability fit");
  if (sBud > 0) reasons.push("budget fit");

  return { score: Number(total.toFixed(3)), reasons };
}