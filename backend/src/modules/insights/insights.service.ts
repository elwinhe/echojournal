// src/modules/insights/insights.service.ts
// Purpose: Build ChatInsights from a session's transcript and (optionally) a fresh profile extraction.

import { getThread, transcript } from "../sessions/session.store";
import { buildProfileFromSession } from "../extract/extract.service";
import {
  AttributeProfile,
  diffProfiles,
  toEvidenceIndex,
  EvidenceItem as ProfileEvidenceItem,
  ProfileDelta,
} from "../profiles/profile.model";
import { getCurrentProfile } from "../profiles/profile.service";
import type { ChatMessage } from "../../shared/types";

export type MoodLabel = "great" | "good" | "meh" | "low" | "bad";

export type ChatInsights = {
  session: {
    mood_label: MoodLabel;
    mood_score: number;                 // -1..1
    trend: "up" | "down" | "flat";      // simple placeholder
    summary: string;
    keywords: string[];
  };
  deltas: ProfileDelta[];
  evidence_index: Record<string, ProfileEvidenceItem[]>;
  mode_mix: Record<"journaling" | "life_advice" | "therapy_like" | "smalltalk" | "check_in", number>;
  actions: Array<{ id: string; text: string; completed: boolean }>;
  wins: string[];
  risk?: { flagged: boolean; phrases: string[]; message_ids: string[] };
};

type GetOpts = { refresh?: boolean };

/**
 * Main entry for insights.
 * Returns { insights, usedProfile, freshProfile? } to match router contract.
 */
export async function getSessionInsights(
  sessionId: string,
  opts: GetOpts = { refresh: true }
): Promise<{ insights: ChatInsights; usedProfile: AttributeProfile; freshProfile?: AttributeProfile }> {
  const messages = getThread(sessionId);
  const text = transcript(sessionId);

  // --- session mood + summary/keywords ---
  const { label, score } = computeMood(messages);
  const summary = buildOneLiner(messages);
  const keywords = pickKeywords(text);

  // --- profiles: current (stored) and optional fresh (non-persisting) ---
  const usedProfile = getCurrentProfile(sessionId);
  const freshProfile = opts.refresh ? await buildProfileFromSession(sessionId, { persist: false }) : undefined;

  // --- deltas & evidence index ---
  const deltas = diffProfiles(usedProfile, freshProfile ?? usedProfile);
  const evidence_index = toEvidenceIndex(freshProfile ?? usedProfile);

  // --- other facets ---
  const mode_mix = estimateModeMix(messages);
  const actions = extractActions(messages);
  const wins = extractWins(messages);
  const risk = detectRisk(messages);

  const insights: ChatInsights = {
    session: {
      mood_label: label,
      mood_score: score,
      trend: "flat", // could be replaced with a 7d trend using check-ins
      summary,
      keywords,
    },
    deltas,
    evidence_index,
    mode_mix,
    actions,
    wins,
    risk,
  };

  return { insights, usedProfile, ...(freshProfile ? { freshProfile } : {}) };
}

// ----------------- helpers (naive, fast) -----------------

function computeMood(thread: ChatMessage[]) {
  const userTexts = thread.filter(m => m.role === "user").map(m => m.text.toLowerCase());
  const txt = userTexts.slice(-6).join(" ");
  const pos = countMatches(txt, /(calm|hopeful|good|better|grateful|progress|proud|relieved)/g);
  const neg = countMatches(txt, /(anxious|tired|overwhelmed|stressed|bad|down|stuck|insomnia|sad)/g);
  let raw = (pos - neg) / Math.max(1, pos + neg); // -1..1
  if (!isFinite(raw)) raw = 0;
  const score = clamp(raw, -1, 1);
  const label: MoodLabel =
    score > 0.5 ? "great" :
    score > 0.15 ? "good" :
    score < -0.5 ? "bad" :
    score < -0.15 ? "low" : "meh";
  return { label, score };
}

function buildOneLiner(thread: ChatMessage[]) {
  const lastUser = [...thread].reverse().find(m => m.role === "user")?.text || "";
  return truncate(`You discussed ${inferTheme(lastUser)} and considered next steps.`, 120);
}

function inferTheme(text: string) {
  const t = text.toLowerCase();
  if (/sleep|insomnia|awake/.test(t)) return "sleep";
  if (/anxious|anxiety|worry/.test(t)) return "anxiety";
  if (/focus|adhd|concentrat/.test(t)) return "focus";
  if (/relationship|friend|partner/.test(t)) return "relationships";
  if (/work|job|career/.test(t)) return "work";
  return "general wellbeing";
}

function pickKeywords(txt: string) {
  const base = ["sleep", "anxiety", "focus", "stress", "relationships", "work", "motivation"];
  return base.filter(k => new RegExp(k, "i").test(txt)).slice(0, 5);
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
    if (match && match[2]) actions.push({ id: `a${i}`, text: match[2], completed: false });
  });
  return actions.slice(0, 5);
}

function extractWins(thread: ChatMessage[]) {
  const wins: string[] = [];
  const userMsgs = thread.filter(m => m.role === "user").slice(-10);
  userMsgs.forEach(m => {
    const match = m.text.match(/\b(i did|i managed to|i was able to)\s+(.+?)(?:\.|$)/i);
    if (match && match[2]) wins.push(match[2]);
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

// tiny utils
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
