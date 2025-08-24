// talk to LLM
// src/modules/chat/chat.service.ts
// Purpose: Own the chat business logic (prompt, safety, trimming, session updates).
// The controller stays thin; infra/llm handles the model call.

import { appendMessage, getThread } from "../sessions/session.store";
import type { ChatMessage } from "../../shared/types";
import { chatLLM } from "../../infra/llm/openai.client";

export type ChatServiceResult = {
  reply: string;
  messages: ChatMessage[];
  flags: { crisis: boolean; filtered: boolean };
};

const SYSTEM_PROMPT =
  "You are a supportive, coaching-style wellness chatbot. Avoid diagnosis and medical advice. Use plain language, ask one gentle question at a time, and suggest small next steps.";

const CRISIS_RX = /\b(suicid|kill myself|self[-\s]?harm|overdose|ending my life)\b/i;

// Keep history small so tokens stay under limits (rough heuristic)
const MAX_MESSAGES = 24;         // last 24 messages (user+assistant)
const MAX_COMBINED_CHARS = 8000; // extra guard

function trimThread(thread: ChatMessage[]): ChatMessage[] {
  let t = thread.slice(-MAX_MESSAGES);
  // soft char budget
  let total = 0;
  for (let i = t.length - 1; i >= 0; i--) {
    const len = t[i]?.text?.length ?? 0;
    total += len;
    if (total > MAX_COMBINED_CHARS) {
      t = t.slice(i + 1);
      break;
    }
  }
  return t;
}

function toLLMMessages(thread: ChatMessage[], crisis: boolean) {
  const sys = crisis
    ? SYSTEM_PROMPT +
      " If the user seems at risk, respond with empathy and encourage contacting local emergency services or the 988 Lifeline (US). Do not provide instructions for self-harm. Keep it supportive."
    : SYSTEM_PROMPT;

  return [
    { role: "system" as const, content: sys },
    ...thread.map((m) => ({ role: m.role, content: m.text }) as const),
  ];
}

/**
 * handleUserMessage
 * - Appends the user message to the session
 * - Detects crisis language (flag only; response stays supportive)
 * - Trims history and calls the LLM
 * - Appends assistant reply and returns final thread + flags
 */
export async function handleUserMessage(sessionId: string, userText: string): Promise<ChatServiceResult> {
  const now = new Date().toISOString();

  // 1) Persist user message
  appendMessage(sessionId, { role: "user", text: userText, ts: now });

  // 2) Pull trimmed thread + safety flags
  const full = getThread(sessionId);
  const crisis = CRISIS_RX.test(userText) || CRISIS_RX.test(full.slice(-6).map((m) => m.text).join(" "));
  const thread = trimThread(full);

  // 3) Model call
  const reply = await chatLLM(toLLMMessages(thread, crisis));

  // 4) Persist assistant message
  appendMessage(sessionId, { role: "assistant", text: reply, ts: new Date().toISOString() });

  // 5) Return data for controller/routers
  return { reply, messages: getThread(sessionId), flags: { crisis, filtered: false } };
}

export function transcript(sessionId: string): string {
  const t = getThread(sessionId);
  let total = 0;
  for (let i = 0; i < t.length; i++) {
    total += t[i]?.text?.length ?? 0;
  }
  return t.map(m => m?.text || "").join(" ");
}
