// Chat controller
// src/modules/chat/chat.controller.ts
// Purpose: HTTP-facing logic for chat. Validates input, updates the session,
// calls the LLM, and returns { reply, messages } to the client.

import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { appendMessage, getThread } from "../sessions/session.store";
import type { ChatMessage } from "../../shared/types";
import { chatLLM } from "../../infra/llm/openai.client";

// Validate POST /chat body
const PostBody = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  text: z.string().min(1, "text is required").max(4000, "text too long"),
});

// Optional: centralize the system prompt here so the service is provider-agnostic
const SYSTEM_PROMPT =
  "You are a supportive, coaching-style wellness chatbot. Avoid diagnosis. Encourage reflection and small next steps. Be concise.";

/** Convert our session thread → LLM message shape */
function toLLMMessages(thread: ChatMessage[]) {
  return [
    { role: "system" as const, content: SYSTEM_PROMPT },
    ...thread.map((m) => ({ role: m.role, content: m.text }) as const),
  ];
}

/**
 * POST /chat
 * Body: { sessionId, text }
 * Flow:
 *   1) append user message to session store
 *   2) call LLM with full thread (system + history)
 *   3) append assistant reply to session store
 *   4) return { reply, messages }
 */
export async function postChat(req: Request, res: Response, next: NextFunction) {
  try {
    const { sessionId, text } = PostBody.parse(req.body);

    // 1) user message → session
    appendMessage(sessionId, { role: "user", text, ts: new Date().toISOString() });

    // 2) fetch thread and call LLM
    const thread = getThread(sessionId);
    const reply = await chatLLM(toLLMMessages(thread));

    // 3) assistant message → session
    appendMessage(sessionId, { role: "assistant", text: reply, ts: new Date().toISOString() });

    // 4) respond
    return res.json({ reply, messages: getThread(sessionId) });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /chat?sessionId=...
 * Returns the current message thread for a session.
 */
export async function getHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const sessionId = String(req.query.sessionId || "");
    if (!sessionId) return res.status(400).json({ error: "sessionId is required" });
    return res.json({ messages: getThread(sessionId) });
  } catch (err) {
    next(err);
  }
}
