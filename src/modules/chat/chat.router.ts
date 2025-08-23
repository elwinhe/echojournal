// src/modules/chat/chat.router.ts
import { Router } from "express";
import { postChat, getHistory } from "./chat.controller";

export const router = Router();

// POST /chat  -> handle a new user message and return { reply, messages }
router.post("/", postChat);

// GET /chat?sessionId=...  -> fetch the current thread
router.get("/", getHistory);