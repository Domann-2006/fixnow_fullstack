/**
 * routes/serviceRoutes.js
 * ─────────────────────────────────────────────────────
 * GET    /api/services                (public)
 * GET    /api/services/categories     (public)
 * GET    /api/services/:id            (public)
 * POST   /api/services               (admin only)
 * PUT    /api/services/:id            (admin only)
 * DELETE /api/services/:id            (admin only)
 */

const express = require("express");
const { body } = require("express-validator");
const router = express.Router();

const {
  getServices,
  getService,
  getCategories,
  createService,
  updateService,
  deleteService,
} = require("../controllers/serviceController");

const { protect, authorize } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validateMiddleware");

// ── Validation rules for create/update ───────────────
const serviceRules = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Service name is required")
    .isLength({ max: 80 })
    .withMessage("Name must be at most 80 characters"),

  body("category").trim().notEmpty().withMessage("Category is required"),

  body("basePriceFrom")
    .optional()
    .isNumeric()
    .withMessage("basePriceFrom must be a number"),
];

// ── Public routes ─────────────────────────────────────

// Must be before /:id so 'categories' isn't treated as an id
router.get("/categories", getCategories);

router.get("/", getServices);
router.get("/:id", getService);

// ── Admin-only routes ─────────────────────────────────
router.post("/", protect, authorize("admin"), serviceRules, validate, createService);
router.put("/:id", protect, authorize("admin"), serviceRules, validate, updateService);
router.delete("/:id", protect, authorize("admin"), deleteService);

module.exports = router;
