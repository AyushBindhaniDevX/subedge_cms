import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class AppError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const timestamp = new Date().toISOString();

  if (err instanceof ZodError) {
    console.warn(`[${timestamp}] ValidationError ${req.method} ${req.originalUrl}`, err.issues);
    res.status(400).json({
      error: 'ValidationError',
      message: 'Invalid request payload.',
      issues: err.issues,
    });
    return;
  }

  if (err instanceof AppError) {
    console.warn(`[${timestamp}] ${err.code} (${err.statusCode}) ${req.method} ${req.originalUrl}: ${err.message}`);
    res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  const notionErr = err as { status?: number; code?: string; message?: string };
  if (notionErr?.code && typeof notionErr?.message === 'string') {
    const status =
      notionErr.status ||
      (notionErr.code === 'object_not_found'
        ? 404
        : notionErr.code === 'rate_limited'
          ? 429
          : notionErr.code === 'validation_error'
            ? 400
            : 502);

    console.error(`[${timestamp}] NotionError (${notionErr.code}) ${req.method} ${req.originalUrl}: ${notionErr.message}`);
    res.status(status).json({
      error: notionErr.code,
      message: notionErr.message,
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Unexpected server error';
  console.error(`[${timestamp}] UnhandledError ${req.method} ${req.originalUrl}:`, err);
  res.status(500).json({
    error: 'INTERNAL_ERROR',
    message,
  });
}
