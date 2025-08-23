import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Mic,
  Square,
  Save,
  AlertTriangle,
  Sparkles,
  Share2,
  Trash2,
  Calendar,
  TrendingUp,
  Shield,
  Clipboard,
  Download,
  Headphones,
  Upload,
  Printer,
  Search,
} from "lucide-react";
import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from "recharts";

/********************
 * Type declarations *
 ********************/
declare global {
  interface Window {
    webkitSpeechRecognition?: any;
    SpeechRecognition?: any;
  }
}

/********************
 * Utility helpers  *
 ********************/
const formatDate = (d: string | number | Date) =>
  new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const todayISO = () => new Date().toISOString();
const uuid = () =>
  typeof globalThis !== "undefined" && (globalThis as any).crypto?.randomUUID
    ? (globalThis as any).crypto.randomUUID()
    : Math.random().toString(36).slice(2);

const downloadText = (filename: string, text: string) => {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

/***********************
 * CSV builder & export *
 ***********************/
export type Entry = {
  id: string;
  dateISO: string;
  transcript: string;
  mood: number; // 1-10
  triggers: string[];
  coping: string[];
  riskLevel: "none" | "concern" | "crisis";
  shareWithTherapist: boolean;
};

const buildCSV = (rows: Entry[]) => {
  const headers = ["date", "mood", "triggers", "coping", "risk", "share", "text"];
  const escape = (s: unknown) => '"' + String(s).replaceAll('"', '""') + '"';
  const lines = [headers.join(",")].concat(
    rows.map((r) =>
      [
        new Date(r.dateISO).toISOString().slice(0, 10),
        r.mood,
        r.triggers.join(";"),
        r.coping.join(";"),
        r.riskLevel,
        r.shareWithTherapist,
        r.transcript,
      ]
        .map(escape)
        .join(",")
    )
  );
  return lines.join("\n");
};

const downloadCSV = (filename: string, rows: Entry[]) => {
  const csv = buildCSV(rows);
  downloadText(filename, csv);
};

/*********************************
 * Speech Recognition (browser)  *
 *********************************/
function getSpeechRecognitionCtor(): any | null {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function useSpeechRecognition() {
  const [supported, setSupported] = useState<boolean>(false);
  const [listening, setListening] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<any | null>(null);

  useEffect(() => {
    const Ctor = getSpeechRecognitionCtor();
    setSupported(!!Ctor);
    if (!Ctor) return;
    try {
      const rec = new Ctor();
      rec.lang = "en-US";
      rec.interimResults = true;
      rec.continuous = true;
      rec.onresult = (e: any) => {
        let t = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          t += e.results[i][0].transcript;
        }
        setTranscript((prev) => (prev && listening ? prev + " " : prev) + t);
      };
      rec.onerror = (ev: any) => {
        setError("Speech recognition error: " + (ev?.error || "unknown"));
      };
      rec.onend = () => setListening(false);
      recRef.current = rec;
    } catch (e: any) {
      setSupported(false);
      setError("Failed to initialize SpeechRecognition. " + (e?.message || ""));
      recRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = () => {
    if (!recRef.current) return;
    setTranscript("");
    setListening(true);
    try {
      recRef.current.start();
    } catch (e) {
      setError("Could not start SpeechRecognition");
    }
  };
  const stop = () => {
    if (!recRef.current) return;
    try {
      recRef.current.stop();
    } catch (e) {
      setError("Could not stop SpeechRecognition");
    }
    setListening(false);
  };

  return { supported, listening, transcript, start, stop, setTranscript, error };
}

/*******************************
 * Simple NLP / classification *
 *******************************/
const MOOD_KEYWORDS = [
  { k: ["ecstatic", "elated", "amazing", "joyful"], score: 9 },
  { k: ["happy", "good", "great", "content"], score: 8 },
  { k: ["okay", "fine", "alright", "neutral"], score: 6 },
  { k: ["tired", "stressed", "meh", "so-so"], score: 4 },
  { k: ["sad", "anxious", "down", "worried"], score: 3 },
  { k: ["terrible", "awful", "panic", "depressed"], score: 2 },
] as const;

const TRIGGER_MAP: Record<string, string[]> = {
  work: ["work", "boss", "deadline", "meeting", "office", "coworker"],
  relationships: ["partner", "relationship", "family", "mom", "dad", "friend", "argument", "breakup"],
  health: ["pain", "sick", "ill", "health", "injury", "doctor"],
  finance: ["money", "rent", "bills", "debt", "finance", "broke"],
  school: ["exam", "study", "class", "homework", "professor", "grade"],
  sleep: ["sleep", "insomnia", "nightmare", "tired"],
};

const COPING_MAP: Record<string, string[]> = {
  exercise: ["run", "walk", "gym", "yoga", "exercise", "hike"],
  breathing: ["breathe", "breathing", "box breathing"],
  meditation: ["meditate", "meditation", "mindful"],
  journaling: ["journal", "wrote", "writing"],
  social: ["call", "talked", "friends", "family", "support group"],
  therapy: ["therapist", "therapy", "session"],
};

function inferMoodScore(text: string) {
  const t = text.toLowerCase();
  for (const row of MOOD_KEYWORDS) {
    if (row.k.some((w) => t.includes(w))) return row.score;
  }
  return 5; // neutral default
}

function extractFromText(text: string, map: Record<string, string[]>) {
  const t = text.toLowerCase();
  const found: string[] = [];
  Object.entries(map).forEach(([label, kws]) => {
    if (kws.some((w) => t.includes(w))) found.push(label);
  });
  return found;
}

function detectRisk(text: string): Entry["riskLevel"] {
  const t = text.toLowerCase();
  const crisisPhrases = [
    "kill myself",
    "suicide",
    "end my life",
    "don't want to wake up",
    "do not want to wake up",
    "hurt myself badly",
  ];
  const concernPhrases = [
    "hopeless",
    "can't go on",
    "worthless",
    "self-harm",
    "cut myself",
  ];
  if (crisisPhrases.some((p) => t.includes(p))) return "crisis";
  if (concernPhrases.some((p) => t.includes(p))) return "concern";
  return "none";
}

/****************
 * Main App     *
 ****************/
export default function App() {
  // View: "journal" or "therapist"
  const [view, setView] = useState<"journal" | "therapist">("journal");

  // ASR engines: browser (WebSpeech) or server (external Whisper/Deepgram stub)
  const [asrEngine, setAsrEngine] = useState<"browser" | "server">("browser");
  const [asrStatus, setAsrStatus] = useState("");

  const { supported: asrSupported, listening, transcript, start, stop, setTranscript, error: asrError } =
    useSpeechRecognition();

  // Entries state with SSR-safe localStorage access
  const seed: Entry[] = [
    {
      id: uuid(),
      dateISO: new Date(Date.now() - 86400000 * 5).toISOString(),
      transcript: "Felt anxious after a tough meeting at work, took a long walk which helped a bit.",
      mood: 4,
      triggers: ["work", "sleep"],
      coping: ["exercise"],
      riskLevel: "none",
      shareWithTherapist: true,
    },
    {
      id: uuid(),
      dateISO: new Date(Date.now() - 86400000 * 3).toISOString(),
      transcript: "Pretty good day, lunch with a friend, slept better.",
      mood: 7,
      triggers: ["relationships"],
      coping: ["social"],
      riskLevel: "none",
      shareWithTherapist: true,
    },
    {
      id: uuid(),
      dateISO: new Date(Date.now() - 86400000 * 1).toISOString(),
      transcript: "Feeling tired and stressed; worried about bills. Did a short meditation before bed.",
      mood: 4,
      triggers: ["finance", "sleep"],
      coping: ["meditation"],
      riskLevel: "concern",
      shareWithTherapist: false,
    },
  ];

  const [entries, setEntries] = useState<Entry[]>(() => {
    if (typeof window === "undefined") return seed; // SSR safety
    try {
      const raw = localStorage.getItem("tvj.entries");
      return raw ? (JSON.parse(raw) as Entry[]) : seed;
    } catch {
      return seed;
    }
  });

  const [consentDefault, setConsentDefault] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const raw = localStorage.getItem("tvj.consentDefault");
      return raw ? JSON.parse(raw) : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("tvj.entries", JSON.stringify(entries));
  }, [entries]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("tvj.consentDefault", JSON.stringify(consentDefault));
  }, [consentDefault]);

  // Draft from transcript
  const [draftMood, setDraftMood] = useState<number>(5);
  const [draftTriggers, setDraftTriggers] = useState<string[]>([]);
  const [draftCoping, setDraftCoping] = useState<string[]>([]);

  useEffect(() => {
    if (!transcript) return;
    setDraftMood(inferMoodScore(transcript));
    setDraftTriggers(extractFromText(transcript, TRIGGER_MAP));
    setDraftCoping(extractFromText(transcript, COPING_MAP));
  }, [transcript]);

  const riskLevel = useMemo(() => detectRisk(transcript), [transcript]);

  const addEntry = () => {
    if (!transcript.trim()) return;
    const entry: Entry = {
      id: uuid(),
      dateISO: todayISO(),
      transcript: transcript.trim(),
      mood: draftMood,
      triggers: Array.from(new Set(draftTriggers)),
      coping: Array.from(new Set(draftCoping)),
      riskLevel,
      shareWithTherapist: consentDefault,
    };
    setEntries((prev) => [entry, ...prev]);
    setTranscript("");
    setDraftMood(5);
    setDraftTriggers([]);
    setDraftCoping([]);
  };

  const deleteEntry = (id: string) => setEntries((prev) => prev.filter((e) => e.id !== id));
  const toggleShare = (id: string) =>
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, shareWithTherapist: !e.shareWithTherapist } : e)));

  /***************
   * Insights    *
   ***************/
  const sorted = useMemo(() => [...entries].sort((a, b) => +new Date(a.dateISO) - +new Date(b.dateISO)), [entries]);
  const chartData = sorted.map((e) => ({ date: formatDate(e.dateISO), mood: e.mood }));

  const weeklyStats = useMemo(() => {
    const now = Date.now();
    const last7 = entries.filter((e) => now - new Date(e.dateISO).getTime() <= 7 * 86400000);
    const prev7 = entries.filter(
      (e) => now - new Date(e.dateISO).getTime() > 7 * 86400000 && now - new Date(e.dateISO).getTime() <= 14 * 86400000
    );
    const avg = (arr: Entry[]) => (arr.length ? arr.reduce((s, x) => s + x.mood, 0) / arr.length : 0);
    return { thisWeek: avg(last7), lastWeek: avg(prev7), delta: avg(last7) - avg(prev7) };
  }, [entries]);

  const triggerCounts = useMemo(() => {
    const c: Record<string, number> = {};
    entries.forEach((e) => e.triggers.forEach((t) => (c[t] = (c[t] || 0) + 1)));
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, [entries]);

  const copingCounts = useMemo(() => {
    const c: Record<string, number> = {};
    entries.forEach((e) => e.coping.forEach((t) => (c[t] = (c[t] || 0) + 1)));
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, [entries]);

  const anyCrisis = entries.some((e) => e.riskLevel === "crisis");
  const anyConcern = entries.some((e) => e.riskLevel === "concern");

  /***********************
   * Therapist Summary   *
   ***********************/
  const [openSummary, setOpenSummary] = useState(false);
  const summaryText = useMemo(() => {
    const last14 = entries.filter((e) => Date.now() - new Date(e.dateISO).getTime() <= 14 * 86400000);
    const avgMood = last14.length ? (last14.reduce((s, x) => s + x.mood, 0) / last14.length).toFixed(1) : "n/a";
    const topTrig = triggerCounts
      .slice(0, 3)
      .map(([k, v]) => `${k} (${v})`)
      .join(", ");
    const quotes = entries
      .slice(0, 3)
      .map((e) => `• "${e.transcript.slice(0, 120)}${e.transcript.length > 120 ? "…" : ""}" (${formatDate(e.dateISO)})`)
      .join("\n");

    const shared = entries.filter((e) => e.shareWithTherapist);
    return `THERAPIST SUMMARY (generated)\n\nTime window: last 14 days\nAverage mood: ${avgMood}\nWeek-over-week delta: ${weeklyStats.delta.toFixed(1)}\nTop triggers: ${topTrig || "—"}\nCoping used: ${
      copingCounts.slice(0, 3).map(([k]) => k).join(", ") || "—"
    }\n\nNotable patient quotes:\n${quotes || "(no recent quotes)"}\n\nEntries marked as shareable: ${shared.length}/${entries.length}`;
  }, [entries, triggerCounts, copingCounts, weeklyStats]);

  const copySummary = async () => {
    await navigator.clipboard.writeText(summaryText);
  };

  const exportJson = () => {
    const rows = entries.map((e) => ({
      date: new Date(e.dateISO).toISOString().slice(0, 10),
      mood: e.mood,
      triggers: e.triggers,
      coping: e.coping,
      riskLevel: e.riskLevel,
      shareWithTherapist: e.shareWithTherapist,
      transcript: e.transcript,
    }));
    downloadText(`voice-journal-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(rows, null, 2));
  };

  /***********************
   * External ASR (stub) *
   ***********************/
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  async function transcribeViaApi(file: File) {
    try {
      setUploading(true);
      setAsrStatus("Uploading to /api/transcribe…");
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      if (!res.ok) throw new Error(await res.text());
      const data = (await res.json()) as { text?: string };
      setTranscript((data && data.text) || "");
      setAsrStatus("Transcribed via external ASR.");
    } catch (e: any) {
      setAsrStatus("External ASR call failed (demo stub). Falling back to sample transcript.");
      setTranscript("(sample) I felt overwhelmed this afternoon but a short walk and deep breathing helped.");
    } finally {
      setUploading(false);
    }
  }

  /**********************
   * Therapist portal VM *
   **********************/
  const { query, setQuery, fromDate, setFromDate, toDate, setToDate, filteredShared, therapistStats } =
    useTherapistFilters(entries);

  /****************
   * Smoke tests  *
   ****************/
  const [testResults, setTestResults] = useState<{ name: string; pass: boolean; detail?: string }[]>([]);
  useEffect(() => {
    const results: { name: string; pass: boolean; detail?: string }[] = [];

    // Test 1: CSV newline & header integrity
    try {
      const csv = buildCSV([
        {
          id: "t1",
          dateISO: "2024-01-02T00:00:00.000Z",
          transcript: "hello",
          mood: 5,
          triggers: [],
          coping: [],
          riskLevel: "none",
          shareWithTherapist: true,
        },
      ]);
      const hasNewline = csv.includes("\n");
      const okHeader = csv.split("\n")[0].startsWith("date,mood,triggers");
      results.push({ name: "CSV newline & headers", pass: hasNewline && okHeader });
    } catch (e: any) {
      results.push({ name: "CSV newline & headers", pass: false, detail: e?.message });
    }

    // Test 1b: CSV escaping (quotes & commas)
    try {
      const csv2 = buildCSV([
        {
          id: "t2",
          dateISO: "2024-01-03T00:00:00.000Z",
          transcript: 'he said, "ok"',
          mood: 6,
          triggers: ["work"],
          coping: [],
          riskLevel: "none",
          shareWithTherapist: false,
        },
      ]);
      const okQuotes = csv2.includes('"he said, ""ok"""');
      const okComma = csv2.includes(',"he said, ""ok"""');
      results.push({ name: "CSV escaping of quotes/commas", pass: okQuotes && okComma });
    } catch (e: any) {
      results.push({ name: "CSV escaping of quotes/commas", pass: false, detail: e?.message });
    }

    // Test 2: Mood inference boundaries
    const m1 = inferMoodScore("I feel happy and content");
    const m2 = inferMoodScore("This is terrible");
    const m3 = inferMoodScore("(unknown)");
    results.push({ name: "Mood inference happy>=8", pass: m1 >= 8, detail: String(m1) });
    results.push({ name: "Mood inference terrible<=2", pass: m2 <= 2, detail: String(m2) });
    results.push({ name: "Mood inference default=5", pass: m3 === 5, detail: String(m3) });

    // Test 3: Risk detection
    results.push({ name: "Risk: crisis phrase", pass: detectRisk("I want to end my life") === "crisis" });
    results.push({ name: "Risk: concern phrase", pass: detectRisk("I feel hopeless") === "concern" });
    results.push({ name: "Risk: none", pass: detectRisk("Today was okay") === "none" });

    // Test 4: SpeechRecognition ctor type-safety
    try {
      const ctor = getSpeechRecognitionCtor();
      const ok = ctor === null || typeof ctor === "function";
      results.push({ name: "SpeechRecognition ctor present or null", pass: ok });
    } catch (e: any) {
      results.push({ name: "SpeechRecognition ctor present or null", pass: false, detail: e?.message });
    }

    setTestResults(results);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /***************
   * UI helpers  *
   ***************/
  const TriggerChip = ({ label, selected, onToggle }: { label: string; selected: boolean; onToggle: () => void }) => (
    <Badge onClick={onToggle} className={`cursor-pointer select-none mr-2 mb-2 ${selected ? "" : "opacity-60"}`}>
      {label}
    </Badge>
  );

  const allTriggerLabels = Object.keys(TRIGGER_MAP);
  const allCopingLabels = Object.keys(COPING_MAP);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white text-slate-900">
      <header className="sticky top-0 z-30 bg-white/70 backdrop-blur border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <Shield className="w-6 h-6" />
          <h1 className="text-xl font-semibold">EchoWell – Therapy Voice Journal (Demo)</h1>

          <div className="ml-6 flex items-center gap-3 text-sm">
            <span className="text-slate-600">View:</span>
            <Button size="sm" variant={view === "journal" ? "default" : "outline"} onClick={() => setView("journal")}>
              Journal
            </Button>
            <Button size="sm" variant={view === "therapist" ? "default" : "outline"} onClick={() => setView("therapist")}>
              Therapist Portal
            </Button>
          </div>

          <div className="ml-auto flex items-center gap-4">
            {view === "journal" && (
              <div className="flex items-center gap-2">
                <Label htmlFor="consent" className="text-sm">
                  Default share with therapist
                </Label>
                <Switch id="consent" checked={consentDefault} onCheckedChange={setConsentDefault} />
              </div>
            )}
            <Button variant="outline" onClick={() => setOpenSummary(true)} className="gap-2">
              <Share2 className="w-4 h-4" /> Therapist Summary
            </Button>
            <Button variant="outline" onClick={exportJson} className="gap-2">
              <Download className="w-4 h-4" /> Export JSON
            </Button>
          </div>
        </div>
      </header>

      {view === "journal" ? (
        <main className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left / center column: journaling + entries */}
          <div className="lg:col-span-2 space-y-6">
            {/* Voice Journal Composer */}
            <Card className="shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <Mic className="w-5 h-5" />Daily Voice Journal
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* ASR engine selector */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Headphones className="w-4 h-4" />
                    <span className="font-medium">ASR Engine</span>
                    <select
                      value={asrEngine}
                      onChange={(e) => setAsrEngine(e.target.value as any)}
                      className="border rounded px-2 py-1 text-sm"
                    >
                      <option value="browser">Browser (Web Speech)</option>
                      <option value="server">External API (stub)</option>
                    </select>
                  </div>
                  {asrEngine === "server" && (
                    <div className="flex items-center gap-2 text-sm">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="audio/*"
                        onChange={(e) => e.target.files?.[0] && transcribeViaApi(e.target.files[0])}
                        className="hidden"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-2"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                      >
                        <Upload className="w-4 h-4" /> {uploading ? "Transcribing…" : "Upload audio & transcribe"}
                      </Button>
                      <span className="text-slate-500">POST /api/transcribe → JSON {"{ text }"}</span>
                    </div>
                  )}
                  {asrStatus && <span className="text-xs text-slate-500">{asrStatus}</span>}
                </div>

                {/* Mic controls (browser ASR) */}
                {asrEngine === "browser" && (
                  <div className="flex items-center gap-3">
                    {!asrSupported && (
                      <div className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">
                        Your environment does not support live speech recognition. You can still type below, or switch to
                        External API (stub) above.
                      </div>
                    )}
                    {!listening ? (
                      <Button onClick={start} className="gap-2" disabled={!asrSupported}>
                        <Mic className="w-4 h-4" /> Start recording
                      </Button>
                    ) : (
                      <Button onClick={stop} variant="destructive" className="gap-2">
                        <Square className="w-4 h-4" /> Stop
                      </Button>
                    )}
                    <div className="text-sm text-slate-600">
                      {listening ? "Listening… speak naturally" : "Press to record, or type"}
                    </div>
                  </div>
                )}

                {asrError && (
                  <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded p-2">{asrError}</div>
                )}

                <div>
                  <Label className="text-sm">Transcript</Label>
                  <Textarea
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    placeholder="E.g., I felt anxious after work today, but walking helped."
                    className="mt-1 h-28"
                  />
                </div>

                {/* Quick classifiers */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-sm">Mood (1–10)</Label>
                    <div className="flex items-center gap-3 mt-2">
                      <Input type="range" min={1} max={10} value={draftMood} onChange={(e) => setDraftMood(Number(e.target.value))} />
                      <div className="w-10 text-center font-semibold">{draftMood}</div>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm">Triggers (tap to toggle)</Label>
                    <div className="mt-2 flex flex-wrap">
                      {allTriggerLabels.map((t) => (
                        <TriggerChip
                          key={t}
                          label={t}
                          selected={draftTriggers.includes(t)}
                          onToggle={() =>
                            setDraftTriggers((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))
                          }
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm">Coping (tap to toggle)</Label>
                    <div className="mt-2 flex flex-wrap">
                      {allCopingLabels.map((t) => (
                        <TriggerChip
                          key={t}
                          label={t}
                          selected={draftCoping.includes(t)}
                          onToggle={() =>
                            setDraftCoping((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))
                          }
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Risk banner */}
                {riskLevel !== "none" && (
                  <div
                    className={`flex items-start gap-2 rounded p-3 border ${
                      riskLevel === "crisis"
                        ? "border-red-300 bg-red-50 text-red-800"
                        : "border-amber-300 bg-amber-50 text-amber-800"
                    }`}
                  >
                    <AlertTriangle className="w-5 h-5 mt-0.5" />
                    <div className="text-sm">
                      {riskLevel === "crisis" ? (
                        <>
                          Potential crisis language detected. If you are in immediate danger or considering self-harm, in the
                          U.S. call or text <strong>988</strong> (Suicide & Crisis Lifeline), or use <strong>911</strong> for
                          emergencies. You can also reach the Crisis Text Line by texting <strong>HOME</strong> to <strong>741741</strong>.
                          You are not alone.
                        </>
                      ) : (
                        <>
                          We detected language suggesting distress. Consider reaching out to a trusted person or your
                          clinician. We can flag this entry for your therapist if you choose.
                        </>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <Button onClick={addEntry} className="gap-2">
                    <Save className="w-4 h-4" /> Save entry
                  </Button>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Sparkles className="w-4 h-4" /> Auto-classifies mood, triggers, and coping — you can adjust before
                    saving.
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Entries */}
            <div className="space-y-3">
              {entries.length === 0 ? (
                <div className="text-slate-600 text-sm">No entries yet — record a journal above.</div>
              ) : (
                entries.map((e) => (
                  <Card key={e.id} className="shadow-sm">
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <div className="shrink-0 text-slate-500 flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span className="text-sm">{formatDate(e.dateISO)}</span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            <Badge>mood: {e.mood}</Badge>
                            {e.triggers.map((t) => (
                              <Badge key={t} variant="outline">
                                {t}
                              </Badge>
                            ))}
                            {e.coping.map((t) => (
                              <Badge key={t} variant="secondary">
                                {t}
                              </Badge>
                            ))}
                            {e.riskLevel !== "none" && (
                              <Badge variant={e.riskLevel === "crisis" ? "destructive" : "default"}>{e.riskLevel}</Badge>
                            )}
                            <Badge variant={e.shareWithTherapist ? "default" : "outline"}>
                              {e.shareWithTherapist ? "share: on" : "share: off"}
                            </Badge>
                          </div>
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{e.transcript}</p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button size="icon" variant="outline" onClick={() => toggleShare(e.id)} title="Toggle share">
                            <Share2 className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteEntry(e.id)} title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>

          {/* Right column: Insights */}
          <aside className="lg:col-span-1">
            <div className="lg:sticky lg:top-16 space-y-4">
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" /> Insights
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="mood" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8884d8" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis domain={[1, 10]} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Area type="monotone" dataKey="mood" stroke="#8884d8" fillOpacity={1} fill="url(#mood)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Avg mood (7d):</span>
                      <span>{weeklyStats.thisWeek ? weeklyStats.thisWeek.toFixed(1) : "—"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">vs last week:</span>
                      <span className={weeklyStats.delta >= 0 ? "text-emerald-600" : "text-rose-600"}>
                        {weeklyStats.delta >= 0 ? "+" : ""}
                        {weeklyStats.delta.toFixed(1)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium mb-1">Top triggers</div>
                    <div className="flex flex-wrap">
                      {triggerCounts.slice(0, 6).map(([t, n]) => (
                        <Badge key={t} className="mr-2 mb-2">
                          {t} · {n}
                        </Badge>
                      ))}
                      {triggerCounts.length === 0 && <div className="text-sm text-slate-500">—</div>}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium mb-1">Coping used</div>
                    <div className="flex flex-wrap">
                      {copingCounts.slice(0, 6).map(([t, n]) => (
                        <Badge key={t} variant="secondary" className="mr-2 mb-2">
                          {t} · {n}
                        </Badge>
                      ))}
                      {copingCounts.length === 0 && <div className="text-sm text-slate-500">—</div>}
                    </div>
                  </div>
                  {(anyCrisis || anyConcern) && (
                    <div
                      className={`rounded p-3 border text-sm ${
                        anyCrisis ? "border-red-300 bg-red-50 text-red-800" : "border-amber-300 bg-amber-50 text-amber-800"
                      }`}
                    >
                      <div className="font-medium mb-1">Safety Notice</div>
                      <p>
                        {anyCrisis
                          ? "Recent entries include crisis language. If you or someone you know is in immediate danger, call or text 988 in the U.S., or your local emergency number."
                          : "Recent entries suggest significant distress. Consider contacting your clinician or a trusted support person."}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle>Privacy & Sharing</CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  <p>
                    Entries are stored in your browser (local only) for this demo. Toggle sharing per entry or set a default
                    above.
                  </p>
                  <p>In production, use end-to-end encryption and explicit consent flows before sharing with therapists.</p>
                </CardContent>
              </Card>
            </div>
          </aside>
        </main>
      ) : (
        /* THERAPIST PORTAL VIEW */
        <main className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card className="shadow-sm print:border-none">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <Search className="w-5 h-5" />Therapist Portal — Shared Entries
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div className="md:col-span-2">
                    <Label className="text-sm">Search in text</Label>
                    <Input onChange={(e) => setQuery(e.target.value)} placeholder="e.g., sleep, bills, argument" value={query} />
                  </div>
                  <div>
                    <Label className="text-sm">From</Label>
                    <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                  </div>
                  <div>
                    <Label className="text-sm">To</Label>
                    <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-2"
                    onClick={() => downloadCSV(`shared-entries-${new Date().toISOString().slice(0, 10)}.csv`, filteredShared)}
                  >
                    <Download className="w-4 h-4" /> Download CSV
                  </Button>
                  <Button size="sm" variant="outline" className="gap-2" onClick={() => window.print()}>
                    <Printer className="w-4 h-4" /> Print
                  </Button>
                </div>

                <div className="text-sm text-slate-600">{filteredShared.length} entries shown</div>

                <div className="space-y-3">
                  {filteredShared.map((e) => (
                    <Card key={e.id} className="border-slate-200">
                      <CardContent className="pt-4">
                        <div className="flex items-start gap-3">
                          <div className="shrink-0 text-slate-500 flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            <span className="text-sm">{formatDate(e.dateISO)}</span>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap mb-2">
                              <Badge>mood: {e.mood}</Badge>
                              {e.triggers.map((t) => (
                                <Badge key={t} variant="outline">
                                  {t}
                                </Badge>
                              ))}
                              {e.coping.map((t) => (
                                <Badge key={t} variant="secondary">
                                  {t}
                                </Badge>
                              ))}
                              {e.riskLevel !== "none" && (
                                <Badge variant={e.riskLevel === "crisis" ? "destructive" : "default"}>{e.riskLevel}</Badge>
                              )}
                            </div>
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{e.transcript}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {filteredShared.length === 0 && <div className="text-sm text-slate-600">No entries match your filters.</div>}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column: rollup */}
          <aside className="lg:col-span-1">
            <div className="lg:sticky lg:top-16 space-y-4">
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle>Rollup (Filtered)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Avg mood:</span> <span>{therapistStats.avgMood}</span>
                  </div>
                  <div>
                    <div className="font-medium mb-1">Top triggers</div>
                    <div className="flex flex-wrap">{therapistStats.topTriggers ? therapistStats.topTriggers : "—"}</div>
                  </div>
                  <div>
                    <div className="font-medium mb-1">Latest quotes</div>
                    <ul className="list-disc pl-5 space-y-1">
                      {filteredShared.slice(0, 3).map((e) => (
                        <li key={e.id}>
                          “{e.transcript.slice(0, 120)}{e.transcript.length > 120 ? "…" : ""}” ({formatDate(e.dateISO)})
                        </li>
                      ))}
                      {filteredShared.length === 0 && <li>—</li>}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>
          </aside>
        </main>
      )}

      {/* Therapist Summary Dialog */}
      <Dialog open={openSummary} onOpenChange={setOpenSummary}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Therapist Summary (Preview)</DialogTitle>
          </DialogHeader>
          <pre className="bg-slate-50 p-3 rounded border max-h-[50vh] overflow-auto whitespace-pre-wrap text-sm">{summaryText}</pre>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={copySummary} className="gap-2">
              <Clipboard className="w-4 h-4" /> Copy
            </Button>
            <Button onClick={() => downloadText("therapist-summary.txt", summaryText)} className="gap-2">
              <Download className="w-4 h-4" /> Download
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Test results banner */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur border rounded px-3 py-2 shadow text-xs">
        <span className="font-medium mr-2">Self-tests:</span>
        {testResults.map((t, i) => (
          <span key={i} className={t.pass ? "text-emerald-700" : "text-rose-700"}>
            {t.pass ? "✔" : "✖"} {t.name}
            {i < testResults.length - 1 ? " · " : ""}
          </span>
        ))}
      </div>

      <footer className="max-w-7xl mx-auto px-4 py-8 text-xs text-slate-500">
        Demo only. This app is not a medical device and does not provide diagnosis or treatment. If this is an emergency,
        call your local emergency number or 988 in the U.S.
      </footer>
    </div>
  );
}

/**********************
 * Therapist portal VM *
 **********************/
function useTherapistFilters(entries: Entry[]) {
  const [query, setQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const sharedEntries = useMemo(() => entries.filter((e) => e.shareWithTherapist), [entries]);
  const filteredShared = useMemo(() => {
    return sharedEntries.filter((e) => {
      const inQuery = query ? e.transcript.toLowerCase().includes(query.toLowerCase()) : true;
      const ts = new Date(e.dateISO).getTime();
      const after = fromDate ? ts >= new Date(fromDate).getTime() : true;
      const before = toDate ? ts <= new Date(toDate).getTime() + 86399999 : true;
      return inQuery && after && before;
    });
  }, [sharedEntries, query, fromDate, toDate]);

  const therapistStats = useMemo(() => {
    const avg = filteredShared.length
      ? (filteredShared.reduce((s, x) => s + x.mood, 0) / filteredShared.length).toFixed(1)
      : "n/a";
    const trig: Record<string, number> = {};
    filteredShared.forEach((e) => e.triggers.forEach((t) => (trig[t] = (trig[t] || 0) + 1)));
    const top = Object.entries(trig)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, v]) => `${k} (${v})`)
      .join(", ");
    return { avgMood: avg, topTriggers: top };
  }, [filteredShared]);

  return { query, setQuery, fromDate, setFromDate, toDate, setToDate, filteredShared, therapistStats };
}
