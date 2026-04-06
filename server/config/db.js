/**
 * config/db.js
 * ─────────────────────────────────────────────────────
 * Establishes and manages the Mongoose connection to MongoDB.
 * Called once at server startup.
 */

const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // Mongoose 8.x uses these options by default; listed for clarity
      serverSelectionTimeoutMS: 5000, // fail fast if mongo is unreachable
    });

    console.log(`✅  MongoDB connected: ${conn.connection.host}`);

    // Log disconnection events (useful in production monitoring)
    mongoose.connection.on("disconnected", () => {
      console.warn("⚠️   MongoDB disconnected");
    });

    mongoose.connection.on("error", (err) => {
      console.error("❌  MongoDB error:", err.message);
    });
  } catch (error) {
    console.error("❌  MongoDB connection failed:", error.message);
    process.exit(1); // crash the process so the host restarts it
  }
};

module.exports = connectDB;
