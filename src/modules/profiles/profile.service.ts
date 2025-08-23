// build/merge profiles; evidence tracking
import { AttributeProfile } from "./profile.model";

const profiles = new Map<string, AttributeProfile>();

export function getCurrentProfile(sessionId: string) { return profiles.get(sessionId) || {}; }
export function setCurrentProfile(sessionId: string, p: AttributeProfile) { profiles.set(sessionId, p); }
