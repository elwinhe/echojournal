// src/modules/checkin/checkin.router.ts
import { Router } from "express";
import { z } from "zod";
import { upsertCheckIn, listCheckIns, deleteCheckIn, UpsertParams, ListParams } from "./checkin.service";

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
  const params: UpsertParams = { sessionId, label } as UpsertParams;
  if (note !== undefined) (params as any).note = note;
  if (date !== undefined) (params as any).date = date;
  res.json(upsertCheckIn(params));
});

router.get("/", (req, res) => {
  const { sessionId, start, end, limit } = GetQuery.parse(req.query);
  const params: ListParams = { sessionId, limit } as ListParams;
  if (start !== undefined) (params as any).start = start;
  if (end !== undefined) (params as any).end = end;
  const { items, count, streak, avg } = listCheckIns(params);
  res.json({ items, count, streak, avg });
});

router.delete("/", (req, res) => {
  const { sessionId, date } = DeleteBody.parse(req.body);
  res.json(deleteCheckIn({ sessionId, date }));
});

export default router;
