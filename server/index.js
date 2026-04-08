/**
 * FixNow API — Entry Point
 * ─────────────────────────────────────────────────────
 * Boots Express, connects to MongoDB, registers all routes,
 * and starts the HTTP server.
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");

const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

// ── Route imports ────────────────────────────────────
const authRoutes = require("./routes/authRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const artisanRoutes = require("./routes/artisanRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const userRoutes = require("./routes/userRoutes");

// ── Connect to database ──────────────────────────────
connectDB();

const app = express();

// ── Global middleware ────────────────────────────────

// CORS — allow the frontend origin (configure CLIENT_URL in .env)
app.use(
  cors({
    origin: [
      process.env.CLIENT_URL || "http://localhost:3000",
      "http://localhost:5173",
      "http://127.0.0.1:5500",

      // ✅ ADD YOUR NETLIFY URL HERE
      "https://fixnowd.netlify.app" 
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Request logging (skip in test environment)
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Parse JSON and URL-encoded bodies
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Serve uploaded files statically (artisan portfolio images, etc.)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ── Health-check endpoint ────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    message: "FixNow API is running",
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ── API routes ───────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/artisans", artisanRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/users", userRoutes);

// ── Error-handling middleware ────────────────────────
// Must be registered AFTER all routes
app.use(notFound);
app.use(errorHandler);

// ── Start server ─────────────────────────────────────
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(
    `\n🔥 FixNow API running in [${process.env.NODE_ENV}] mode on port ${PORT}`
  );
  console.log(`   Health: http://localhost:${PORT}/api/health\n`);
});

// Graceful shutdown on unhandled rejections
process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection:", err.message);
  server.close(() => process.exit(1));
});

module.exports = app; // exported for testing
