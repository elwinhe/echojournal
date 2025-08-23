// src/modules/insights/insights.router.ts
import { Router } from "express";
import { z } from "zod";
import { getThread, transcript } from "../sessions/session.store";
import { extractProfile } from "../../infra/llm/openai.client";
import { getCurrentProfile } from "../profiles/profile.service";
import type { ChatMessage, AttributeProfile } from "../../shared/types";

export const router = Router();

const Query = z.object({
  sessionId: z.string().min(1),
  // If true, also run extraction to produce a fresh profile for diffing (default: true)
  refresh: z
    .string()
    .optional()
    .transform(v => (v ?? "true").toLowerCase() !== "false"),
});

type EvidenceItem = { message_id?: string; text: string; mode?: string; ts?: string };
type Delta = {
  key: string; // e.g., "concerns", "style.structured"
  change: "added" | "updated" | "removed";
  from?: any;
  to?: any;
  confidence?: number;
  evidence?: EvidenceItem[];
};
type ChatInsights = {
  session: {
    mood_label: "great" | "good" | "meh" | "low" | "bad";
    mood_score: number; // -1..1
    trend: "up" | "down" | "flat";
    summary: string;
    keywords: string[];
  };
  deltas: Delta[];
  evidence_index: Record<string, EvidenceItem[]>;
  mode_mix: Record<"journaling" | "life_advice" | "therapy_like" | "smalltalk" | "check_in", number>;
  actions: Array<{ id: string; text: string; completed: boolean }>;
  wins: string[];
  risk?: { flagged: boolean; phrases: string[]; message_ids: string[] };
};

router.get("/", async (req, res, next) => {
  try {
    const { sessionId, refresh } = Query.parse(req.query);
    const messages = getThread(sessionId);
    const text = transcript(sessionId);

    // --- Build session mood + summary (naive + fast; swap for LLM later if you want) ---
    const { label, score } = computeMood(messages);
    const summary = buildOneLiner(messages);
    const keywords = pickKeywords(text);

    // --- Profiles: diff current (stored) vs fresh (extracted now) for deltas ---
    const currentProfile = getCurrentProfile(sessionId);
    const freshProfile: AttributeProfile | null = refresh ? await extractProfile(text) : null;
    const deltas = diffProfiles(currentProfile, freshProfile ?? currentProfile);

    // --- Evidence index: prefer evidence from freshProfile if available ---
    const evidence_index = toEvidenceIndex(freshProfile ?? currentProfile);

    // --- Simple mode mix (heuristic) ---
    const mode_mix = estimateModeMix(messages);

    // --- Actions & wins (toy extraction) ---
    const actions = extractActions(messages);
    const wins = extractWins(messages);

    const insights: ChatInsights = {
      session: {
        mood_label: label,
        mood_score: score,
        trend: "flat", // you can compare to last saved insights if you start storing them
        summary,
        keywords,
      },
      deltas,
      evidence_index,
      mode_mix,
      actions,
      wins,
      risk: detectRisk(messages),
    };

    res.json({
      insights,
      usedProfile: currentProfile,
      ...(freshProfile ? { freshProfile } : {}),
    });
  } catch (e) {
    next(e);
  }
});

// ----------------- helpers (naive, hackathon-friendly) -----------------

function computeMood(thread: ChatMessage[]) {
  const userTexts = thread.filter(m => m.role === "user").map(m => m.text.toLowerCase());
  const txt = userTexts.slice(-6).join(" "); // last few turns
  const pos = countMatches(txt, /(calm|hopeful|good|better|grateful|progress|proud)/g);
  const neg = countMatches(txt, /(anxious|tired|overwhelmed|stressed|bad|down|stuck|insomnia)/g);
  let raw = (pos - neg) / Math.max(1, pos + neg); // -1..1
  if (!isFinite(raw)) raw = 0;
  const score = clamp(raw, -1, 1);
  const label: ChatInsights["session"]["mood_label"] =
    score > 0.5 ? "great" : score > 0.15 ? "good" : score < -0.5 ? "bad" : score < -0.15 ? "low" : "meh";
  return { label, score };
}

function buildOneLiner(thread: ChatMessage[]) {
  const lastUser = [...thread].reverse().find(m => m.role === "user")?.text || "";
  // keep it short; you can swap to an LLM summary later
  return truncate(`You discussed ${inferTheme(lastUser)} and considered next steps.`, 120);
}

function inferTheme(text: string) {
  const t = text.toLowerCase();
  if (/sleep|insomnia|awake/.test(t)) return "sleep";
  if (/anxious|anxiety|worry/.test(t)) return "anxiety";
  if (/focus|adhd|concentrat/.test(t)) return "focus";
  if (/relationship|friend|partner/.test(t)) return "relationships";
  return "general wellbeing";
}

function pickKeywords(txt: string) {
  const base = ["sleep", "anxiety", "focus", "stress", "relationships", "work", "motivation"];
  return base.filter(k => new RegExp(k, "i").test(txt)).slice(0, 5);
}

function diffProfiles(a: AttributeProfile = {}, b: AttributeProfile = {}): Delta[] {
  const deltas: Delta[] = [];
  // concerns (array)
  const aSet = new Set((a.concerns || []).map(x => x.toLowerCase()));
  const bSet = new Set((b.concerns || []).map(x => x.toLowerCase()));
  for (const c of bSet) if (!aSet.has(c)) deltas.push({ key: "concerns", change: "added", to: c });
  for (const c of aSet) if (!bSet.has(c)) deltas.push({ key: "concerns", change: "removed", from: c });

  // goals (array)
  const aG = new Set((a.goals || []).map(x => x.toLowerCase()));
  const bG = new Set((b.goals || []).map(x => x.toLowerCase()));
  for (const g of bG) if (!aG.has(g)) deltas.push({ key: "goals", change: "added", to: g });
  for (const g of aG) if (!bG.has(g)) deltas.push({ key: "goals", change: "removed", from: g });

  // style booleans
  if ((a.style?.structured ?? null) !== (b.style?.structured ?? null)) {
    deltas.push({ key: "style.structured", change: "updated", from: a.style?.structured, to: b.style?.structured });
  }
  if ((a.style?.coachingTone ?? null) !== (b.style?.coachingTone ?? null)) {
    deltas.push({ key: "style.coachingTone", change: "updated", from: a.style?.coachingTone, to: b.style?.coachingTone });
  }

  // availability / budget
  if ((a.availability ?? null) !== (b.availability ?? null)) {
    deltas.push({ key: "availability", change: "updated", from: a.availability, to: b.availability });
  }
  if ((a.budget ?? null) !== (b.budget ?? null)) {
    deltas.push({ key: "budget", change: "updated", from: a.budget, to: b.budget });
  }

  // attach confidence/evidence when present on b
  if (b.evidence?.length) {
    const ev = b.evidence.map(e => ({ text: e.text }));
    deltas.forEach(d => (d.evidence = ev));
  }

  return deltas;
}

function toEvidenceIndex(p: AttributeProfile = {}) {
  const idx: Record<string, EvidenceItem[]> = {};
  (p.evidence || []).forEach(e => {
    const key = e.key || "general";
    idx[key] ||= [];
    idx[key].push({ text: e.text, ts: undefined });
  });
  return idx;
}

function estimateModeMix(thread: ChatMessage[]) {
  const counts = { journaling: 0, life_advice: 0, therapy_like: 0, smalltalk: 0, check_in: 0 };
  const userMsgs = thread.filter(m => m.role === "user");
  userMsgs.forEach(m => {
    const t = m.text.toLowerCase();
    if (/^day\s*\d+|today i feel|check-?in/.test(t)) counts.check_in++;
    else if (/dear journal|today i|i've been thinking/.test(t)) counts.journaling++;
    else if (/what should i do|how do i|advice/.test(t)) counts.life_advice++;
    else if (/i feel|i notice|i want to work on/.test(t)) counts.therapy_like++;
    else counts.smalltalk++;
  });
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  (Object.keys(counts) as (keyof typeof counts)[]).forEach(k => (counts[k] = counts[k] / total));
  return counts;
}

function extractActions(thread: ChatMessage[]) {
  const actions: Array<{ id: string; text: string; completed: boolean }> = [];
  const userMsgs = thread.filter(m => m.role === "user").slice(-10);
  userMsgs.forEach((m, i) => {
    const match = m.text.match(/\b(i will|i'm going to|i plan to)\s+(.+?)(?:\.|$)/i);
    if (match) actions.push({ id: `a${i}`, text: match[2], completed: false });
  });
  return actions.slice(0, 5);
}

function extractWins(thread: ChatMessage[]) {
  const wins: string[] = [];
  const userMsgs = thread.filter(m => m.role === "user").slice(-10);
  userMsgs.forEach(m => {
    const match = m.text.match(/\b(i did|i managed to|i was able to)\s+(.+?)(?:\.|$)/i);
    if (match) wins.push(match[2]);
  });
  return wins.slice(0, 5);
}

function detectRisk(thread: ChatMessage[]) {
  const rx = /(suicid|kill myself|self-?harm|overdose)/i;
  const flaggedIds: string[] = [];
  thread.forEach((m, i) => {
    if (m.role === "user" && rx.test(m.text)) flaggedIds.push(String(i));
  });
  return { flagged: flaggedIds.length > 0, phrases: flaggedIds.length ? ["risk_phrase_detected"] : [], message_ids: flaggedIds };
}

function countMatches(s: string, re: RegExp) {
  const m = s.match(re);
  return m ? m.length : 0;
}
function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}
function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}
