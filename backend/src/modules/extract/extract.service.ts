// src/modules/extract/extract.service.ts
// Purpose: Build an AttributeProfile from a session transcript,
// validate/normalize it, and (optionally) persist it.

import { transcript } from "../sessions/session.store";
import { extractProfile as llmExtractProfile } from "../../infra/llm/openai.client";
import {
  AttributeProfile,
  AttributeProfileSchema,
  emptyProfile,
  pruneProfile,
} from "../profiles/profile.model";
import { upsertProfile } from "../profiles/profile.service";

type Options = { persist?: boolean };

/**
 * Build a profile from the chat transcript of a session.
 * - Reads transcript from the in-memory session store
 * - Calls the LLM extractor (with naive fallback inside client)
 * - Validates & prunes the result
 * - Optionally persists as the current profile for the session
 */
export async function buildProfileFromSession(
  sessionId: string,
  opts: Options = { persist: true }
): Promise<AttributeProfile> {
  const text = transcript(sessionId) || "";

  // If there is no history yet, return an empty profile
  if (!text.trim()) {
    const p = emptyProfile();
    if (opts.persist) upsertProfile(sessionId, p);
    return p;
  }

  // Call LLM (or naive fallback inside the client)
  const raw = await llmExtractProfile(text);

  // Validate & normalize
  const parsed = AttributeProfileSchema.safeParse(raw);
  const cleaned: AttributeProfile = pruneProfile(parsed.success ? parsed.data : (raw as AttributeProfile));

  if (opts.persist) upsertProfile(sessionId, cleaned);
  return cleaned;
}
