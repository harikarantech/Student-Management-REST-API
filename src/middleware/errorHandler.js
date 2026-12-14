import { ApiError } from "../utils/ApiError.js";

// MySQL / network error codes that mean "the database cannot be reached or used".
const DB_UNAVAILABLE_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EHOSTUNREACH",
  "PROTOCOL_CONNECTION_LOST",
  "ER_ACCESS_DENIED_ERROR",
  "ER_BAD_DB_ERROR",
  "ER_NO_SUCH_TABLE",
  "ER_CON_COUNT_ERROR",
]);

export function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} not found`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ApiError) {
    const body = { success: false, message: err.message };
    if (err.errors) body.errors = err.errors;
    return res.status(err.status).json(body);
  }

  // Malformed JSON or oversized body from express.json()
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Malformed JSON in request body" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request body is too large" });
  }

  // Log details on the server only. Never send SQL, stack traces or credentials to the client.
  const detail = process.env.NODE_ENV === "production" ? (err.code ?? err.message) : err.stack ?? err.message;
  console.error(`[error] ${req.method} ${req.originalUrl}:`, detail);

  if (DB_UNAVAILABLE_CODES.has(err.code)) {
    return res.status(503).json({ success: false, message: "Database is unavailable. Please try again later." });
  }
  return res.status(500).json({ success: false, message: "Internal server error" });
}
