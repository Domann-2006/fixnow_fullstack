/**
 * routes/artisanRoutes.js
 * ─────────────────────────────────────────────────────
 * GET  /api/artisans              (public)   — list / search artisans
 * GET  /api/artisans/me           (artisan)  — own profile
 * GET  /api/artisans/:id          (public)   — single artisan profile
 * PUT  /api/artisans/onboarding   (artisan)  — multi-step onboarding
 * PUT  /api/artisans/availability (artisan)  — toggle available flag
 */

const express = require("express");
const { body } = require("express-validator");
const router = express.Router();

const {
  getArtisans,
  getArtisan,
  getMyArtisanProfile,
  updateOnboarding,
  toggleAvailability,
} = require("../controllers/artisanController");

const { protect, authorize } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validateMiddleware");

// ── Validation rules ──────────────────────────────────

// Step-3 pricing fields validation
const onboardingStep3Rules = [
  body("callOutFee")
    .optional()
    .isNumeric({ min: 0 })
    .withMessage("Call-out fee must be a positive number"),

  body("hourlyRate")
    .optional()
    .isNumeric({ min: 0 })
    .withMessage("Hourly rate must be a positive number"),
];

// ── Routes ────────────────────────────────────────────

// Public: list all artisans (with optional filters)
router.get("/", getArtisans);

// Protected: must be before /:id to avoid clash
router.get(
  "/me",
  protect,
  authorize("artisan", "admin"),
  getMyArtisanProfile
);

// Protected: multi-step onboarding (artisans only)
router.put(
  "/onboarding",
  protect,
  authorize("artisan"),
  onboardingStep3Rules,
  validate,
  updateOnboarding
);

// Protected: toggle availability
router.put(
  "/availability",
  protect,
  authorize("artisan"),
  toggleAvailability
);

// Public: single artisan profile
router.get("/:id", getArtisan);

module.exports = router;
