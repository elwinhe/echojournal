// In-memory or Redis-backed chat logs
import { ChatMessage } from "../../shared/types";

const sessions = new Map<string, ChatMessage[]>();

export function getThread(id: string) { return sessions.get(id) || []; }
export function appendMessage(id: string, msg: ChatMessage) {
  const t = sessions.get(id) || []; t.push(msg); sessions.set(id, t); return t;
}
export function transcript(id: string) {
  return getThread(id).map(m => `${m.role.toUpperCase()}: ${m.text}`).join("\n");
}
