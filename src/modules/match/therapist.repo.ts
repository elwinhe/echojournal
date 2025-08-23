// src/modules/match/therapist.repo.ts
import fs from "fs";
import path from "path";
import { z } from "zod";
import { TherapistSchema } from "./therapist.model";

export type Therapist = z.infer<typeof TherapistSchema>;

export function loadTherapists(): Therapist[] {
  const file = process.env.THERAPISTS_PATH
    ?? path.resolve(process.cwd(), "data/therapists.json");
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const arr: unknown[] = Array.isArray(raw) ? raw : raw?.therapists ?? [];
  return arr.map((t, i) => {
    try { return TherapistSchema.parse(t); }
    catch (e) { throw new Error(`Invalid therapist at index ${i}: ${String(e)}`); }
  });
}
