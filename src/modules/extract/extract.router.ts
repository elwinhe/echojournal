// src/modules/extract/extract.router.ts
import { Router } from "express";
import { postExtract } from "./extract.controller";
export const router = Router();
router.post("/", postExtract);
