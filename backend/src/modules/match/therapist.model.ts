// src/modules/match/therapist.model.ts
import { z } from "zod";

export const BudgetEnum = z.enum(["low", "med", "high"]);

export const TherapistSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  approaches: z.array(z.string()).min(1),          // e.g., ["CBT","ACT"]
  concerns: z.array(z.string()).min(1),            // e.g., ["anxiety","sleep"]
  style: z.object({
    structured: z.boolean(),
    coachingTone: z.boolean(),
  }),
  availability: z.string().min(1),                 // free-text for MVP: "evenings PST"
  budget: BudgetEnum,
});

export type Therapist = z.infer<typeof TherapistSchema>;
