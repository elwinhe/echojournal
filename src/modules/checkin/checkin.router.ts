// src/modules/checkin/checkin.router.ts
import { Router } from "express";
import { z } from "zod";

/**
 * Minimal in-memory store:
 * Map<sessionId, Map<YYYY-MM-DD, MoodEntry>>
 * Hackathon-friendly; swap for DB later.
 */
type MoodLabel = "great" | "good" | "meh" | "low" | "bad";
type MoodEntry = {
  date: string;                // YYYY-MM-DD (UTC by default)
  label: MoodLabel;
  note?: string;
  source: "check_in" | "chat-inferred";
  ts: string;                  // ISO when saved
};
const store = new Map<string, Map<string, MoodEntry>>();

export const router = Router();

// ---------- Validation ----------
const UpsertBody = z.object({
  sessionId: z.string().min(1),
  label: z.enum(["great", "good", "meh", "low", "bad"]),
  note: z.string().max(1000).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD")
    .optional(),
});

const GetQuery = z.object({
  sessionId: z.string().min(1),
  start: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "start must be YYYY-MM-DD")
    .optional(),
  end: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "end must be YYYY-MM-DD")
    .optional(),
  limit: z.coerce.number().int().positive().max(90).default(14),
});

// ---------- Helpers ----------
const todayUTC = () => new Date().toISOString().slice(0, 10); // YYYY-MM-DD
function getMap(sessionId: string) {
  let m = store.get(sessionId);
  if (!m) {
    m = new Map<string, MoodEntry>();
    store.set(sessionId, m);
  }
  return m;
}
function toArraySortedDesc(m: Map<string, MoodEntry>) {
  return [...m.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
}
function between(date: string, start?: string, end?: string) {
  if (start && date < start) return false;
  if (end && date > end) return false;
  return true;
}
function computeStreak(entries: MoodEntry[]) {
  // count consecutive days from most recent backward (any label counts)
  if (!entries.length) return 0;
  const dates = new Set(entries.map((e) => e.date));
  let streak = 0;
  let cursor = new Date();
  for (;;) {
    const dStr = cursor.toISOString().slice(0, 10);
    if (dates.has(dStr)) {
      streak++;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

// ---------- Routes ----------

/**
 * POST /checkin
 * Body: { sessionId, label, note?, date? }
 * - Upserts a check-in for the given date (defaults to today UTC)
 * - Returns { saved, recent, streak }
 */
router.post("/", (req, res) => {
  const { sessionId, label, note, date } = UpsertBody.parse(req.body);
  const day = date ?? todayUTC();

  const m = getMap(sessionId);
  const saved: MoodEntry = {
    date: day,
    label,
    note,
    source: "check_in",
    ts: new Date().toISOString(),
  };
  m.set(day, saved);

  const recent = toArraySortedDesc(m).slice(0, 30);
  const streak = computeStreak(recent);

  return res.json({ saved, recent, streak });
});

/**
 * GET /checkin?sessionId=...&start=YYYY-MM-DD&end=YYYY-MM-DD&limit=14
 * - Fetches a range (or last N days if no range)
 * - Returns { items, count, streak }
 */
router.get("/", (req, res) => {
  const { sessionId, start, end, limit } = GetQuery.parse(req.query);
  const m = getMap(sessionId);

  let items = toArraySortedDesc(m);
  if (start || end) {
    items = items.filter((e) => between(e.date, start, end));
  } else {
    items = items.slice(0, limit);
  }

  const streak = computeStreak(toArraySortedDesc(m)); // streak is based on all entries
  return res.json({ items, count: items.length, streak });
});

/**
 * DELETE /checkin
 * Body: { sessionId, date }
 * - Removes a check-in for a specific date
 */
const DeleteBody = z.object({
  sessionId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
router.delete("/", (req, res) => {
  const { sessionId, date } = DeleteBody.parse(req.body);
  const m = getMap(sessionId);
  const existed = m.delete(date);
  const recent = toArraySortedDesc(m).slice(0, 30);
  const streak = computeStreak(recent);
  return res.json({ deleted: existed, recent, streak });
});

export default router;
