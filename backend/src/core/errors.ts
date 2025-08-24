import { NextFunction, Request, Response } from "express";

export class HttpError extends Error {
  status: number; details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message); this.status = status; this.details = details;
  }
}
export function errorMiddleware(err: any, _req: Request, res: Response, _next: NextFunction) {
  const status = err.status || 500;
  res.status(status).json({ error: err.message ?? "internal_error", details: err.details });
}
