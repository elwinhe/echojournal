// src/modules/checkin/checkin.router.ts
import { Router } from "express";
import { z } from "zod";
import { upsertCheckIn, listCheckIns, deleteCheckIn } from "./checkin.service";

export const router = Router();

// ---------- Validation ----------
const UpsertBody = z.object({
  sessionId: z.string().min(1),
  label: z.enum(["great", "good", "meh", "low", "bad"]),
  note: z.string().max(1000).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), // defaults to todayUTC in service
});

const GetQuery = z.object({
  sessionId: z.string().min(1),
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  end:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  limit: z.coerce.number().int().positive().max(90).default(14),
});

const DeleteBody = z.object({
  sessionId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

// ---------- Routes ----------
router.post("/", (req, res) => {
  const { sessionId, label, note, date } = UpsertBody.parse(req.body);
  res.json(upsertCheckIn({ sessionId, label, note, date }));
});

router.get("/", (req, res) => {
  const { sessionId, start, end, limit } = GetQuery.parse(req.query);
  const { items, count, streak, avg } = listCheckIns({ sessionId, start, end, limit });
  res.json({ items, count, streak, avg });
});

router.delete("/", (req, res) => {
  const { sessionId, date } = DeleteBody.parse(req.body);
  res.json(deleteCheckIn({ sessionId, date }));
});

export default router;
