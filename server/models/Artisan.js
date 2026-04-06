/**
 * models/Artisan.js
 * ─────────────────────────────────────────────────────
 * Extended profile for users who register as artisans.
 * Always paired with a User document (userId reference).
 *
 * Mirrors the multi-step artisan onboarding shown in
 * artisan_signup_1 and artisan_signup_2 screens.
 */

const mongoose = require("mongoose");

// ── Sub-schema: portfolio item ────────────────────────
const portfolioItemSchema = new mongoose.Schema(
  {
    imageUrl: { type: String, required: true },
    caption: { type: String, default: "" },
    serviceCategory: { type: String, default: "" },
  },
  { _id: false }
);

// ── Sub-schema: availability slot ────────────────────
const availabilitySchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      required: true,
    },
    startTime: { type: String, required: true }, // "09:00"
    endTime: { type: String, required: true },   // "17:00"
  },
  { _id: false }
);

// ── Main artisan schema ───────────────────────────────
const artisanSchema = new mongoose.Schema(
  {
    // ── Reference to core user account ───────────────
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // ── Professional identity ─────────────────────────
    headline: {
      type: String,
      default: "",
      maxlength: 100,
    }, // e.g. "Master Electrician & Smart Home Specialist"

    bio: {
      type: String,
      default: "",
      maxlength: 2000,
    },

    // ── Skills & services ─────────────────────────────
    primaryService: {
      type: String,
      required: [true, "Primary service is required"],
      trim: true,
    }, // e.g. "Electrical Work"

    subSpecialties: {
      type: [String],
      default: [],
    }, // ["Panel Upgrades", "EV Charger Installation", ...]

    serviceIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Service",
      },
    ], // linked to Service documents

    // ── Pricing ───────────────────────────────────────
    callOutFee: {
      type: Number,
      default: 0,
      min: 0,
    }, // base fee just to show up (₦)

    hourlyRate: {
      type: Number,
      default: 0,
      min: 0,
    }, // per hour (₦)

    // ── Location ──────────────────────────────────────
    location: {
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      country: { type: String, default: "Nigeria" },
      coordinates: {
        // GeoJSON point for proximity searches
        type: { type: String, enum: ["Point"], default: "Point" },
        coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
      },
    },

    // ── Verification ──────────────────────────────────
    ninVerified: { type: Boolean, default: false },
    ninNumber: { type: String, select: false, default: null },
    isVerifiedPro: { type: Boolean, default: false }, // admin-granted badge
    isAvailable: { type: Boolean, default: true },

    // ── Ratings ───────────────────────────────────────
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    completedJobs: {
      type: Number,
      default: 0,
    },

    // ── Portfolio ─────────────────────────────────────
    portfolio: {
      type: [portfolioItemSchema],
      default: [],
    },

    // ── Availability schedule ─────────────────────────
    availability: {
      type: [availabilitySchema],
      default: [],
    },

    // ── Onboarding state ──────────────────────────────
    onboardingStep: {
      type: Number,
      default: 1,
      min: 1,
      max: 5,
    },
    onboardingComplete: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Indexes ───────────────────────────────────────────
// userId index is created automatically via unique: true
artisanSchema.index({ primaryService: 1 });
artisanSchema.index({ "location.city": 1 });
artisanSchema.index({ averageRating: -1 });
artisanSchema.index({ "location.coordinates": "2dsphere" }); // geo queries

const Artisan = mongoose.model("Artisan", artisanSchema);
module.exports = Artisan;
