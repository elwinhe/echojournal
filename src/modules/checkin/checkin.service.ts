// src/modules/checkin/checkin.service.ts
// Business logic for daily mood check-ins → mood calendar.
// In-memory store for hackathon; swap for DB later without changing callers.

export type MoodLabel = "great" | "good" | "meh" | "low" | "bad";

export type MoodEntry = {
  date: string;                // YYYY-MM-DD (UTC)
  label: MoodLabel;
  note?: string;
  source: "check_in" | "chat-inferred";
  ts: string;                  // ISO save timestamp
};

type CheckinMap = Map<string, Map<string, MoodEntry>>; // Map<sessionId, Map<date, entry>>

const store: CheckinMap = new Map();

// ----------------- helpers -----------------

export const todayUTC = () => new Date().toISOString().slice(0, 10); // YYYY-MM-DD

function getMap(sessionId: string) {
  let m = store.get(sessionId);
  if (!m) {
    m = new Map<string, MoodEntry>();
    store.set(sessionId, m);
  }
  return m;
}

function sortDesc(entries: MoodEntry[]) {
  return [...entries].sort((a, b) => (a.date < b.date ? 1 : -1));
}

function between(date: string, start?: string, end?: string) {
  if (start && date < start) return false;
  if (end && date > end) return false;
  return true;
}

export function computeStreak(entries: MoodEntry[]) {
  // consecutive-day streak ending today (UTC), regardless of label
  if (!entries.length) return 0;
  const set = new Set(entries.map((e) => e.date));
  let streak = 0;
  const cursor = new Date(); // now UTC
  while (true) {
    const d = cursor.toISOString().slice(0, 10);
    if (set.has(d)) {
      streak++;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

// map moods to a numeric value for charts/averages
export function moodValue(label: MoodLabel): number {
  switch (label) {
    case "great": return 1.0;
    case "good":  return 0.5;
    case "meh":   return 0.0;
    case "low":   return -0.5;
    case "bad":   return -1.0;
  }
}

// ----------------- core API -----------------

export type UpsertParams = {
  sessionId: string;
  label: MoodLabel;
  note?: string;
  date?: string; // default: todayUTC()
  source?: MoodEntry["source"]; // default: "check_in"
};

/**
 * Upsert (create or replace) a check-in for a given date.
 * Returns saved entry, recent list (last 30), and current streak.
 */
export function upsertCheckIn(params: UpsertParams) {
  const { sessionId, label, source = "check_in" } = params;
  const date = params.date ?? todayUTC();

  const m = getMap(sessionId);
  const saved: MoodEntry = {
    date,
    label,
    source,
    ts: new Date().toISOString(),
  };
  if (params.note !== undefined) saved.note = params.note;
  m.set(date, saved);

  const recent = sortDesc([...m.values()]).slice(0, 30);
  const streak = computeStreak(recent);

  return { saved, recent, streak };
}

export type ListParams = {
  sessionId: string;
  start?: string;   // YYYY-MM-DD (inclusive)
  end?: string;     // YYYY-MM-DD (inclusive)
  limit?: number;   // if no range, return last N (default 14)
};

/**
 * List check-ins by date range OR last N.
 * Returns items (sorted desc), count, streak, and simple averages.
 */
export function listCheckIns(params: ListParams) {
  const { sessionId, start, end, limit = 14 } = params;
  const m = getMap(sessionId);

  let items = sortDesc([...m.values()]);
  if (start || end) {
    items = items.filter((e) => between(e.date, start, end));
  } else {
    items = items.slice(0, limit);
  }

  const count = items.length;
  const streak = computeStreak(sortDesc([...m.values()]));

  // simple stats for charts
  const avg = count ? items.reduce((s, e) => s + moodValue(e.label), 0) / count : 0;

  return { items, count, streak, avg };
}

export type DeleteParams = {
  sessionId: string;
  date: string; // YYYY-MM-DD
};

/**
 * Delete a specific day's check-in.
 * Returns deleted flag, recent list (last 30), and streak.
 */
export function deleteCheckIn(params: DeleteParams) {
  const { sessionId, date } = params;
  const m = getMap(sessionId);
  const deleted = m.delete(date);

  const recent = sortDesc([...m.values()]).slice(0, 30);
  const streak = computeStreak(recent);

  return { deleted, recent, streak };
}

// ----------------- extras / convenience -----------------

/** Convert list output to a plotting series: [{x: date, y: value}] */
export function toSeries(items: MoodEntry[]) {
  // return ascending for charts
  const asc = [...items].sort((a, b) => (a.date > b.date ? 1 : -1));
  return asc.map((e) => ({ x: e.date, y: moodValue(e.label), label: e.label, note: e.note }));
}

/**
 * 7d trend: compare average of last 7 days vs. previous 7 days.
 * Returns "up" | "down" | "flat".
 */
export function trend7d(sessionId: string) {
  const m = getMap(sessionId);
  const all = sortDesc([...m.values()]); // newest first
  const last7 = all.slice(0, 7);
  const prev7 = all.slice(7, 14);

  const mean = (arr: MoodEntry[]) => (arr.length ? arr.reduce((s, e) => s + moodValue(e.label), 0) / arr.length : 0);
  const a = mean(last7);
  const b = mean(prev7);

  const delta = a - b;
  const EPS = 0.1;
  return delta > EPS ? "up" : delta < -EPS ? "down" : "flat";
}
