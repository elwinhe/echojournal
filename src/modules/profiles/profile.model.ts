// src/modules/profiles/profile.model.ts
import { z } from "zod";

/** -------------------- Zod Schemas & Types -------------------- */

export const ModeEnum = z.enum([
  "journaling",
  "life_advice",
  "therapy_like",
  "smalltalk",
  "check_in",
]);

export const BudgetEnum = z.enum(["low", "med", "high"]);

export const EvidenceSchema = z.object({
  key: z.string(),                              // attribute key the evidence supports
  text: z.string().min(1),                      // short quoted snippet
  confidence: z.number().min(0).max(1).default(0.5),
  message_id: z.string().optional(),
  session_id: z.string().optional(),
  mode: ModeEnum.optional(),
  ts: z.string().datetime().optional(),         // ISO timestamp
});

export const StyleSchema = z.object({
  structured: z.boolean().optional(),
  coachingTone: z.boolean().optional(),
});

export const PreferencesSchema = z.object({
  homework: z.boolean().optional(),
  session_length: z.union([z.string(), z.number()]).optional(), // e.g., "30m", 45
});

export const AttributeProfileSchema = z.object({
  mood: z.string().optional(),                  // e.g., "anxious"
  concerns: z.array(z.string()).optional(),     // ["anxiety","sleep"]
  goals: z.array(z.string()).optional(),        // ["improve sleep"]
  style: StyleSchema.optional(),
  preferences: PreferencesSchema.optional(),
  availability: z.string().optional(),          // "evenings PST"
  budget: BudgetEnum.optional(),
  evidence: z.array(EvidenceSchema).optional(), // explainability
});

export type EvidenceItem = z.infer<typeof EvidenceSchema>;
export type AttributeProfile = z.infer<typeof AttributeProfileSchema>;

/** Delta type for insights / audit */
export type ProfileDelta = {
  key: string;                                  // e.g., "concerns", "style.structured"
  change: "added" | "updated" | "removed";
  from?: any;
  to?: any;
  evidence?: EvidenceItem[];
};

/** -------------------- Helpers -------------------- */

/** Create an empty profile */
export function emptyProfile(): AttributeProfile {
  return {};
}

/** Normalize budget strings (e.g., "medium" -> "med") */
export function normalizeBudget(b?: string | null): AttributeProfile["budget"] | undefined {
  if (!b) return undefined;
  const x = String(b).toLowerCase().trim();
  if (x === "medium") return "med";
  if (x === "med" || x === "low" || x === "high") return x as any;
  return undefined;
}

/** Merge arrays with case-insensitive de-dupe, preserving order (base first, then incoming) */
function mergeStringArrays(base?: string[], incoming?: string[], ci = true): string[] | undefined {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (s?: string) => {
    if (!s) return;
    const k = ci ? s.toLowerCase() : s;
    if (!seen.has(k)) { seen.add(k); out.push(s); }
  };
  base?.forEach(push);
  incoming?.forEach(push);
  return out.length ? out : undefined;
}

/** Keep newest-first evidence and cap length */
function mergeEvidence(
  base?: EvidenceItem[],
  incoming?: EvidenceItem[],
  max = 16
): EvidenceItem[] | undefined {
  const all = [...(incoming || []), ...(base || [])];
  return all.length ? all.slice(0, max) : undefined;
}

/**
 * Merge two profiles (immutable).
 * Rules:
 *  - Arrays (concerns/goals): union with de-dupe.
 *  - Booleans in style/preferences: if incoming defined, take it; else keep base.
 *  - Strings (mood/availability): prefer incoming if defined (non-empty).
 *  - Budget normalized via normalizeBudget.
 *  - Evidence: newest-first, capped.
 *  - Removes empty arrays/undefined via pruneProfile().
 */
export function mergeProfiles(
  base: AttributeProfile,
  incoming: AttributeProfile,
  opts?: { evidenceMax?: number; dedupeCaseInsensitive?: boolean }
): AttributeProfile {
  const ci = opts?.dedupeCaseInsensitive ?? true;
  const evidenceMax = opts?.evidenceMax ?? 16;

  const out: AttributeProfile = {
    mood: chooseStr(base.mood, incoming.mood),
    concerns: mergeStringArrays(base.concerns, incoming.concerns, ci),
    goals: mergeStringArrays(base.goals, incoming.goals, ci),
    style: {
      structured: chooseBool(base.style?.structured, incoming.style?.structured),
      coachingTone: chooseBool(base.style?.coachingTone, incoming.style?.coachingTone),
    },
    preferences: {
      homework: chooseBool(base.preferences?.homework, incoming.preferences?.homework),
      session_length: chooseDefined(base.preferences?.session_length, incoming.preferences?.session_length),
    },
    availability: chooseStr(base.availability, incoming.availability),
    budget: normalizeBudget(incoming.budget ?? base.budget),
    evidence: mergeEvidence(base.evidence, incoming.evidence, evidenceMax),
  };

  return pruneProfile(out);
}

function chooseStr(a?: string, b?: string) {
  const v = (b ?? "").trim();
  if (v) return v;
  return a?.trim() || undefined;
}

function chooseBool(a?: boolean, b?: boolean) {
  return typeof b === "boolean" ? b : (typeof a === "boolean" ? a : undefined);
}

function chooseDefined<T>(a?: T, b?: T): T | undefined {
  return b !== undefined ? b : a !== undefined ? a : undefined;
}

/** Remove empty arrays/objects and undefined fields; clamp evidence confidence */
export function pruneProfile(p: AttributeProfile): AttributeProfile {
  const clone: AttributeProfile = JSON.parse(JSON.stringify(p)) as any;

  // Clean arrays
  if (clone.concerns && clone.concerns.length === 0) delete clone.concerns;
  if (clone.goals && clone.goals.length === 0) delete clone.goals;
  if (clone.evidence && clone.evidence.length === 0) delete clone.evidence;

  // Clamp evidence confidence and trim text
  if (clone.evidence) {
    clone.evidence = clone.evidence.map((e) => ({
      ...e,
      text: (e.text || "").trim(),
      confidence: clamp(typeof e.confidence === "number" ? e.confidence : 0.5, 0, 1),
    }));
  }

  // Drop empty nested objects
  if (clone.style && !hasAnyDefined(clone.style)) delete clone.style;
  if (clone.preferences && !hasAnyDefined(clone.preferences)) delete clone.preferences;

  // Normalize budget one more time
  clone.budget = normalizeBudget(clone.budget);

  return clone;
}

function hasAnyDefined(obj: Record<string, any>) {
  return Object.values(obj).some((v) => v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0));
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

/**
 * Compute a simple diff between two profiles for insights.
 *  - Concerns/Goals: per-item add/remove.
 *  - Style/Preferences booleans: updated when value changes.
 *  - Availability/Budget/Mood: updated when string changes.
 *  - Attaches evidence from `b` when available.
 */
export function diffProfiles(a: AttributeProfile = {}, b: AttributeProfile = {}): ProfileDelta[] {
  const deltas: ProfileDelta[] = [];

  // concerns
  const aC = new Set((a.concerns || []).map((x) => x.toLowerCase()));
  const bC = new Set((b.concerns || []).map((x) => x.toLowerCase()));
  for (const c of bC) if (!aC.has(c)) deltas.push({ key: "concerns", change: "added", to: c });
  for (const c of aC) if (!bC.has(c)) deltas.push({ key: "concerns", change: "removed", from: c });

  // goals
  const aG = new Set((a.goals || []).map((x) => x.toLowerCase()));
  const bG = new Set((b.goals || []).map((x) => x.toLowerCase()));
  for (const g of bG) if (!aG.has(g)) deltas.push({ key: "goals", change: "added", to: g });
  for (const g of aG) if (!bG.has(g)) deltas.push({ key: "goals", change: "removed", from: g });

  // style
  if ((a.style?.structured ?? null) !== (b.style?.structured ?? null)) {
    deltas.push({ key: "style.structured", change: "updated", from: a.style?.structured, to: b.style?.structured });
  }
  if ((a.style?.coachingTone ?? null) !== (b.style?.coachingTone ?? null)) {
    deltas.push({ key: "style.coachingTone", change: "updated", from: a.style?.coachingTone, to: b.style?.coachingTone });
  }

  // preferences
  if ((a.preferences?.homework ?? null) !== (b.preferences?.homework ?? null)) {
    deltas.push({ key: "preferences.homework", change: "updated", from: a.preferences?.homework, to: b.preferences?.homework });
  }
  if ((a.preferences?.session_length ?? null) !== (b.preferences?.session_length ?? null)) {
    deltas.push({
      key: "preferences.session_length",
      change: "updated",
      from: a.preferences?.session_length,
      to: b.preferences?.session_length,
    });
  }

  // strings
  if ((a.mood ?? null) !== (b.mood ?? null)) {
    deltas.push({ key: "mood", change: "updated", from: a.mood, to: b.mood });
  }
  if ((a.availability ?? null) !== (b.availability ?? null)) {
    deltas.push({ key: "availability", change: "updated", from: a.availability, to: b.availability });
  }
  if ((a.budget ?? null) !== (b.budget ?? null)) {
    deltas.push({ key: "budget", change: "updated", from: a.budget, to: b.budget });
  }

  // attach evidence (if any on b)
  if (b.evidence?.length) {
    const ev = b.evidence.slice(0, 3); // keep it light
    deltas.forEach((d) => (d.evidence = ev));
  }

  return deltas;
}

/** Build a map of evidence by key for quick UI lookup */
export function toEvidenceIndex(p: AttributeProfile = {}): Record<string, EvidenceItem[]> {
  const idx: Record<string, EvidenceItem[]> = {};
  (p.evidence || []).forEach((e) => {
    const k = e.key || "general";
    (idx[k] ||= []).push(e);
  });
  return idx;
}
