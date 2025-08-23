// cross-module types
export type ChatMessage = { role: "user"|"assistant"; text: string; ts: string; };
export type AttributeProfile = {
  mood?: string; concerns?: string[]; goals?: string[];
  style?: { structured?: boolean; coachingTone?: boolean };
  availability?: string; budget?: "low"|"med"|"high";
  evidence?: Array<{ key: string; text: string; confidence: number }>;
};
