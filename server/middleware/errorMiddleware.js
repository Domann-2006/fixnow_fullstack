/**
 * middleware/errorMiddleware.js
 * ─────────────────────────────────────────────────────
 * Two handlers that must be registered AFTER all routes:
 *
 *  1. notFound   — converts 404s into JSON responses
 *  2. errorHandler — centralised error formatter
 */

/**
 * notFound
 * Catches requests that didn't match any route and creates
 * a structured 404 error for the next handler.
 */
const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404);
  next(error);
};

/**
 * errorHandler
 * Formats all errors (route errors, thrown errors, Mongoose
 * validation errors, JWT errors) into a consistent JSON shape:
 *
 * {
 *   success: false,
 *   message: "Human-readable message",
 *   errors: [...] | undefined   // field-level validation errors
 * }
 */
const errorHandler = (err, req, res, next) => {
  // Default to 500 unless the response status was already set
  let statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || "Internal Server Error";
  let errors = undefined;

  // ── Mongoose: document not found ─────────────────
  if (err.name === "CastError" && err.kind === "ObjectId") {
    statusCode = 404;
    message = "Resource not found";
  }

  // ── Mongoose: duplicate key (unique constraint) ───
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message = `A record with that ${field} already exists`;
  }

  // ── Mongoose: validation errors ───────────────────
  if (err.name === "ValidationError") {
    statusCode = 422;
    message = "Validation failed";
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // ── JWT errors ────────────────────────────────────
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token";
  }
  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired";
  }

  // Stack trace in development only — never leak to production
  const stack = process.env.NODE_ENV === "development" ? err.stack : undefined;

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
    ...(stack && { stack }),
  });
};

module.exports = { notFound, errorHandler };
