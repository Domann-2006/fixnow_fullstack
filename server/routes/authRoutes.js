/**
 * routes/authRoutes.js
 * ─────────────────────────────────────────────────────
 * POST /api/auth/signup
 * POST /api/auth/login
 * GET  /api/auth/me           (protected)
 * POST /api/auth/refresh      (protected)
 */

const express = require("express");
const { body } = require("express-validator");
const router = express.Router();

const {
  signup,
  login,
  getMe,
  refreshToken,
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validateMiddleware");

// ── Validation rule sets ──────────────────────────────

const signupRules = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 80 })
    .withMessage("Name must be between 2 and 80 characters"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),

  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),

  body("role")
    .optional()
    .isIn(["user", "artisan"])
    .withMessage("Role must be 'user' or 'artisan'"),

  body("phone")
    .optional({ nullable: true })
    .isMobilePhone("any")
    .withMessage("Please provide a valid phone number"),
];

const loginRules = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email"),

  body("password").notEmpty().withMessage("Password is required"),
];

// ── Routes ────────────────────────────────────────────

// Register a new account (user or artisan)
router.post("/signup", signupRules, validate, signup);

// Log in and receive a JWT
router.post("/login", loginRules, validate, login);

// Return the currently authenticated user's profile
router.get("/me", protect, getMe);

// Issue a fresh token (call before current one expires)
router.post("/refresh", protect, refreshToken);

module.exports = router;
