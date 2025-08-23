// src/modules/chat/chat.types.ts
// Central types & schemas for the chat module.

import { z } from "zod";
import type { ChatMessage } from "../../shared/types";

/** Roles used when talking to the LLM */
export type ChatRole = "system" | "user" | "assistant";

/** Minimal message shape for the LLM client */
export type LLMMessage = { role: ChatRole; content: string };

/** ---- HTTP: POST /chat ---- */
export const PostChatBodySchema = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  text: z.string().min(1, "text is required").max(4000, "text too long"),
});
export type PostChatBody = z.infer<typeof PostChatBodySchema>;

export type ChatFlags = { crisis: boolean; filtered: boolean };

export type PostChatResponse = {
  reply: string;
  messages: ChatMessage[];
  flags?: ChatFlags; // optional metadata (e.g., crisis flagged)
};

/** ---- HTTP: GET /chat ---- */
export const GetHistoryQuerySchema = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
});
export type GetHistoryQuery = z.infer<typeof GetHistoryQuerySchema>;

export type GetHistoryResponse = { messages: ChatMessage[] };

/** ---- Shared constants (import in service/controller) ---- */

/** Simple keyword screen for potential crises (non-exhaustive, non-clinical). */
export const CRISIS_RX =
  /\b(suicid|kill myself|self[-\s]?harm|overdose|ending my life)\b/i;

/** Soft limits to keep history within model token budget. */
export const MAX_MESSAGES = 24;
export const MAX_COMBINED_CHARS = 8000;

/** Default system prompt for the wellness chatbot. */
export const SYSTEM_PROMPT =
  "You are a supportive, coaching-style wellness chatbot. Avoid diagnosis and medical advice. Use plain language, ask one gentle question at a time, and suggest small next steps.";
