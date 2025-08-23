import { Router } from "express";
import { z } from "zod";
import { appendMessage, getThread } from "../sessions/session.store";
import { chatLLM } from "../../infra/llm/openai.client";

export const router = Router();
const Body = z.object({ sessionId: z.string(), text: z.string().min(1) });

router.post("/", async (req, res, next) => {
  try {
    const { sessionId, text } = Body.parse(req.body);
    appendMessage(sessionId, { role: "user", text, ts: new Date().toISOString() });
    const reply = await chatLLM([{ role:"system", content:"Supportive, coaching style. Avoid diagnosis." }, ...getThread(sessionId).map(m => ({ role: m.role, content: m.text }))]);
    appendMessage(sessionId, { role: "assistant", text: reply, ts: new Date().toISOString() });
    res.json({ reply, messages: getThread(sessionId) });
  } catch (e) { next(e); }
});
