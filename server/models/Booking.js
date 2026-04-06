/**
 * models/Booking.js
 * ─────────────────────────────────────────────────────
 * Represents a service booking between a customer (User)
 * and an artisan.
 *
 * Mirrors the booking_details screen flow:
 *  Step 1 – choose artisan (select_artisan)
 *  Step 2 – pick date / time slot   ← booking_details
 *  Step 3 – confirm & pay
 *  Step 4 – confirmation
 */

const mongoose = require("mongoose");

// ── Status flow ───────────────────────────────────────
//  pending → confirmed → in_progress → completed
//                      ↘ cancelled
const STATUS = ["pending", "confirmed", "in_progress", "completed", "cancelled"];

const bookingSchema = new mongoose.Schema(
  {
    // ── Parties ───────────────────────────────────────
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
    },

    artisanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Artisan",
      required: [true, "Artisan is required"],
    },

    // ── What is being booked ──────────────────────────
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "Service is required"],
    },

    serviceName: {
      type: String,
      required: true,
    }, // denormalised so it survives if the Service doc changes

    // ── Scheduling ────────────────────────────────────
    scheduledDate: {
      type: Date,
      required: [true, "Scheduled date is required"],
    },

    timeSlot: {
      type: String,
      required: [true, "Time slot is required"],
    }, // "Morning (8am – 12pm)", "Afternoon (12pm – 4pm)", etc.

    // ── Address of service delivery ───────────────────
    address: {
      street: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
    },

    // ── Notes from the customer ───────────────────────
    notes: {
      type: String,
      default: "",
      maxlength: 1000,
    },

    // ── Pricing snapshot (locked at booking time) ─────
    callOutFee: { type: Number, default: 0 },
    estimatedHours: { type: Number, default: 1 },
    hourlyRate: { type: Number, default: 0 },
    totalEstimate: { type: Number, default: 0 },

    // ── Status ────────────────────────────────────────
    status: {
      type: String,
      enum: STATUS,
      default: "pending",
    },

    // ── Cancellation ──────────────────────────────────
    cancelledBy: {
      type: String,
      enum: ["user", "artisan", "admin", null],
      default: null,
    },
    cancellationReason: {
      type: String,
      default: null,
    },

    // ── Review (written after completion) ────────────
    review: {
      rating: { type: Number, min: 1, max: 5, default: null },
      comment: { type: String, default: null },
      createdAt: { type: Date, default: null },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Indexes ───────────────────────────────────────────
bookingSchema.index({ userId: 1, status: 1 });
bookingSchema.index({ artisanId: 1, status: 1 });
bookingSchema.index({ scheduledDate: 1 });
bookingSchema.index({ status: 1 });

// ── Virtual: is the booking active? ──────────────────
bookingSchema.virtual("isActive").get(function () {
  return ["pending", "confirmed", "in_progress"].includes(this.status);
});

const Booking = mongoose.model("Booking", bookingSchema);
module.exports = Booking;
