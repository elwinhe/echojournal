// src/modules/match/match.router.ts
import { Router } from "express";
import { postMatch } from "./match.controller";

export const router = Router();
router.post("/", postMatch);
