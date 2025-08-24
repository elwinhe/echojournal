// src/modules/profiles/profile.service.ts
// Purpose: Owns storage + operations for AttributeProfile (get, merge, replace, clear).

import {
    AttributeProfile,
    AttributeProfileSchema,
    mergeProfiles,
    pruneProfile,
    emptyProfile,
    diffProfiles,
  } from "./profile.model";
  
  const store = new Map<string, AttributeProfile>(); // Map<sessionId, profile>
  
  export function getCurrentProfile(sessionId: string): AttributeProfile {
    return store.get(sessionId) ?? emptyProfile();
  }
  
  /** Replace the whole profile (validates + prunes). Returns the saved profile and delta vs. previous. */
  export function replaceProfile(
    sessionId: string,
    incoming: unknown
  ): { profile: AttributeProfile; delta: ReturnType<typeof diffProfiles> } {
    const prev = getCurrentProfile(sessionId);
    const parsed = AttributeProfileSchema.safeParse(incoming);
    const cleaned: AttributeProfile = pruneProfile(parsed.success ? parsed.data : emptyProfile());
    store.set(sessionId, cleaned);
    return { profile: cleaned, delta: diffProfiles(prev, cleaned) };
  }
  
  /** Merge a patch into the current profile (union arrays, take defined scalars). */
  export function mergeIntoProfile(
    sessionId: string,
    patch: unknown
  ): { profile: AttributeProfile; delta: ReturnType<typeof diffProfiles> } {
    const prev = getCurrentProfile(sessionId);
    const parsed = AttributeProfileSchema.safeParse(patch);
    const cleanedPatch: AttributeProfile = pruneProfile(parsed.success ? parsed.data : emptyProfile());
    const merged: AttributeProfile = mergeProfiles(prev, cleanedPatch);
    store.set(sessionId, merged);
    return { profile: merged, delta: diffProfiles(prev, merged) };
  }
  
  /** Delete current profile for session. */
  export function clearProfile(sessionId: string): { deleted: boolean } {
    const existed = store.delete(sessionId);
    return { deleted: existed };
  }
  
  export function upsertProfile(
    sessionId: string,
    patch: unknown,
    opts?: { replace?: boolean }
  ) {
    return opts?.replace
      ? replaceProfile(sessionId, patch)
      : mergeIntoProfile(sessionId, patch);
  }