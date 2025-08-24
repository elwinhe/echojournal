// src/modules/insights/insights.router.ts
import { Router } from "express";
import { getInsights } from "./insights.controller";
export const router = Router();
router.get("/", getInsights);
