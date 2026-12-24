import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export const notFound = (what = "This") => new ApiError(404, "not_found", `${what} was not found.`);

export const isDuplicate = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: unknown }).code === 11000;

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const send = (status: number, code: string, message: string, extra = {}) =>
    void res.status(status).json({ error: { code, message, ...extra } });

  if (error instanceof ApiError) return send(error.status, error.code, error.message, error.extra);
  if (error instanceof ZodError) return send(400, "invalid", error.issues[0]?.message ?? "Check what you sent.");
  if (error instanceof multer.MulterError) {
    return error.code === "LIMIT_FILE_SIZE"
      ? send(413, "too_large", "The photo is too large.")
      : send(400, "invalid", "The photo could not be read.");
  }
  // express.json ke errors (toota hua JSON, bohat bari body)
  const status = (error as { status?: number }).status;
  if (status && status >= 400 && status < 500) return send(status, "invalid", "The request could not be read.");

  console.error(error);
  send(500, "server", "Something went wrong on our side. Please try again.");
};
