/**
 * models/Service.js
 * ─────────────────────────────────────────────────────
 * Represents a type of service offered on the platform.
 * Seeded at startup; artisans link to one or more services.
 *
 * Mirrors the service cards shown in browse_services_1/2.
 */

const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema(
  {
    // ── Identity ──────────────────────────────────────
    name: {
      type: String,
      required: [true, "Service name is required"],
      unique: true,
      trim: true,
    }, // "Electrical Work"

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    }, // "electrical-work"

    description: {
      type: String,
      default: "",
      maxlength: 500,
    },

    // ── Categorisation ────────────────────────────────
    category: {
      type: String,
      trim: true,
      default: "General",
    }, // "Home Repair", "Cleaning", "Beauty", etc.

    icon: {
      type: String,
      default: "build", // Google Material Symbol name
    },

    // ── Pricing reference ─────────────────────────────
    basePriceFrom: {
      type: Number,
      default: 0,
    }, // starting price shown on the browse page (₦)

    // ── Status ────────────────────────────────────────
    isActive: {
      type: Boolean,
      default: true,
    },

    // ── Stats (denormalised for fast reads) ───────────
    artisanCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ───────────────────────────────────────────
// slug index is created automatically via unique: true
serviceSchema.index({ category: 1 });
serviceSchema.index({ isActive: 1 });

// ── Pre-save: auto-generate slug from name ────────────
serviceSchema.pre("save", function (next) {
  if (this.isModified("name")) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();
  }
  next();
});

const Service = mongoose.model("Service", serviceSchema);
module.exports = Service;
