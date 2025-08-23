// LLM client; falls back to naive
import OpenAI from "openai";
import { env } from "../../config/env";

const openai = env.OPENAI_API_KEY ? new OpenAI({ apiKey: env.OPENAI_API_KEY }) : null;

export async function chatLLM(messages: Array<{role:"user"|"assistant"|"system"; content:string}>) {
  if (!openai) return "Thanks for sharing. What felt helpful today?";
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.5,
    messages
  });
  const content = resp.choices?.[0]?.message?.content;
  return content ?? "I'm here.";
}

export async function extractProfile(transcript: string) {
  if (!openai) return naiveExtract(transcript); // fallback
  const sys = "Extract a SMALL wellness profile as strict JSON. Keys: mood, concerns[], goals[], style{structured,coachingTone}, availability, budget, evidence[]. No diagnosis. Conservative.";
  const user = `Transcript:\n<<<\n${transcript}\n>>>\nNow return the JSON profile.`;
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.2,
    messages: [{ role:"system", content: sys }, { role:"user", content: user }],
    response_format: { type: "json_object" }
  });
  const content = resp.choices?.[0]?.message?.content || "{}";
  return JSON.parse(content);
}

// naive fallback for hackathon
function naiveExtract(text: string) {
  const t = text.toLowerCase();
  const concerns = [/anx(ious|iety)/.test(t) ? "anxiety": null, /(sleep|insomnia)/.test(t) ? "sleep": null].filter(Boolean);
  return {
    mood: /(good|meh|low|bad|anxious)/.exec(t)?.[0],
    concerns: concerns.length ? concerns : undefined,
    goals: /(sleep better|reduce anxiety)/.exec(t) ? [RegExp.$1] : undefined,
    style: { structured: /plan|step-by-step|structure/.test(t) || undefined, coachingTone: /coach|actionable/.test(t) || undefined },
    availability: /(morning|afternoon|evening)s?\s+(pst|est|cst|mst)/.exec(t)?.[0],
    evidence: []
  };
}
