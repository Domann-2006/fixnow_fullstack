/**
 * routes/bookingRoutes.js
 * ─────────────────────────────────────────────────────
 * POST  /api/bookings                   (user)    — create booking
 * GET   /api/bookings/user              (user)    — my bookings as customer
 * GET   /api/bookings/artisan           (artisan) — my bookings as artisan
 * GET   /api/bookings/:id               (owner | artisan)
 * PATCH /api/bookings/:id/status        (artisan | admin) — update status
 * PATCH /api/bookings/:id/cancel        (user | artisan | admin)
 * POST  /api/bookings/:id/review        (user, after completion)
 */

const express = require("express");
const { body } = require("express-validator");
const router = express.Router();

const {
  createBooking,
  getUserBookings,
  getArtisanBookings,
  getBooking,
  updateBookingStatus,
  cancelBooking,
  submitReview,
} = require("../controllers/bookingController");

const { protect, authorize } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validateMiddleware");

// ── Validation rules ──────────────────────────────────

const createBookingRules = [
  body("artisanId")
    .notEmpty()
    .withMessage("artisanId is required")
    .isMongoId()
    .withMessage("artisanId must be a valid ID"),

  body("serviceId")
    .notEmpty()
    .withMessage("serviceId is required")
    .isMongoId()
    .withMessage("serviceId must be a valid ID"),

  body("scheduledDate")
    .notEmpty()
    .withMessage("scheduledDate is required")
    .isISO8601()
    .withMessage("scheduledDate must be a valid date (ISO 8601)")
    .custom((value) => {
      if (new Date(value) < new Date()) {
        throw new Error("scheduledDate must be in the future");
      }
      return true;
    }),

  body("timeSlot")
    .trim()
    .notEmpty()
    .withMessage("timeSlot is required"),

  body("estimatedHours")
    .optional()
    .isInt({ min: 1, max: 24 })
    .withMessage("estimatedHours must be between 1 and 24"),
];

const reviewRules = [
  body("rating")
    .notEmpty()
    .withMessage("Rating is required")
    .isInt({ min: 1, max: 5 })
    .withMessage("Rating must be between 1 and 5"),

  body("comment")
    .optional()
    .isLength({ max: 1000 })
    .withMessage("Comment must be at most 1000 characters"),
];

// ── Routes ────────────────────────────────────────────

// All booking routes require authentication
router.use(protect);

// Create a new booking (customers)
router.post("/", createBookingRules, validate, createBooking);

// Customer: view own bookings — must be before /:id
router.get("/user", getUserBookings);

// Artisan: view own bookings — must be before /:id
router.get("/artisan", authorize("artisan", "admin"), getArtisanBookings);

// Single booking detail
router.get("/:id", getBooking);

// Artisan updates booking status
router.patch(
  "/:id/status",
  authorize("artisan", "admin"),
  body("status").notEmpty().withMessage("status is required"),
  validate,
  updateBookingStatus
);

// Cancel a booking (user or artisan)
router.patch("/:id/cancel", cancelBooking);

// Submit a review after completion (user only)
router.post("/:id/review", reviewRules, validate, submitReview);

module.exports = router;
