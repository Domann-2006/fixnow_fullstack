/**
 * routes/userRoutes.js
 * ─────────────────────────────────────────────────────
 * GET   /api/users/profile           (auth) — own profile
 * PUT   /api/users/profile           (auth) — update profile
 * PUT   /api/users/password          (auth) — change password
 * GET   /api/users/dashboard         (auth) — booking stats
 * GET   /api/users                   (admin) — all users
 * PATCH /api/users/:id/deactivate    (admin) — toggle active
 */

const express = require("express");
const { body } = require("express-validator");
const router = express.Router();

const {
  getProfile,
  updateProfile,
  changePassword,
  getDashboard,
  getAllUsers,
  toggleUserActive,
} = require("../controllers/userController");

const { protect, authorize } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validateMiddleware");

// ── Validation rules ──────────────────────────────────

const updateProfileRules = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage("Name must be between 2 and 80 characters"),

  body("phone")
    .optional({ nullable: true })
    .isMobilePhone("any")
    .withMessage("Please provide a valid phone number"),
];

const changePasswordRules = [
  body("currentPassword")
    .notEmpty()
    .withMessage("Current password is required"),

  body("newPassword")
    .notEmpty()
    .withMessage("New password is required")
    .isLength({ min: 6 })
    .withMessage("New password must be at least 6 characters"),
];

// ── All routes require auth ───────────────────────────
router.use(protect);

router.get("/dashboard", getDashboard);
router.get("/profile", getProfile);
router.put("/profile", updateProfileRules, validate, updateProfile);
router.put("/password", changePasswordRules, validate, changePassword);

// ── Admin routes ──────────────────────────────────────
router.get("/", authorize("admin"), getAllUsers);
router.patch("/:id/deactivate", authorize("admin"), toggleUserActive);

module.exports = router;
