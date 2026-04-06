/**
 * controllers/authController.js
 * ─────────────────────────────────────────────────────
 * Handles user registration and login.
 * Artisan signup is a two-phase process:
 *   Phase 1 → POST /auth/signup  (role: 'artisan') — creates User + empty Artisan
 *   Phase 2 → PUT  /artisans/onboarding             — fills in professional details
 */

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Artisan = require("../models/Artisan");

// ── Helper: generate a signed JWT ────────────────────
const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

// ── Helper: send the token + user in a consistent shape ──
const sendAuthResponse = (res, statusCode, user, token) => {
  res.status(statusCode).json({
    success: true,
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      isVerified: user.isVerified,
    },
  });
};

// ────────────────────────────────────────────────────
//  POST /api/auth/signup
// ────────────────────────────────────────────────────
/**
 * Register a new user or artisan.
 *
 * Body: { name, email, password, role?, phone? }
 *
 * When role === 'artisan' an empty Artisan document is also
 * created so onboarding can reference it immediately.
 */
const signup = async (req, res, next) => {
  try {
    const { name, email, password, role = "user", phone } = req.body;

    // ── Duplicate email check ─────────────────────────
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    // ── Create the user document ──────────────────────
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password, // hashed by pre-save hook in User model
      role,
      phone: phone || null,
    });

    // ── If artisan: scaffold an empty Artisan profile ─
    if (role === "artisan") {
      await Artisan.create({
        userId: user._id,
        primaryService: "Pending", // updated during onboarding
        onboardingStep: 1,
        onboardingComplete: false,
      });
    }

    const token = signToken(user._id);
    sendAuthResponse(res, 201, user, token);
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  POST /api/auth/login
// ────────────────────────────────────────────────────
/**
 * Log in an existing user.
 *
 * Body: { email, password }
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // ── Fetch user WITH password (select: false on model) ─
    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select("+password");

    if (!user) {
      // Same message for both "not found" and "wrong password"
      // to prevent user enumeration
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // ── Compare password ──────────────────────────────
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // ── Account status checks ──────────────────────────
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Please contact support.",
      });
    }

    const token = signToken(user._id);
    sendAuthResponse(res, 200, user, token);
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  GET /api/auth/me
// ────────────────────────────────────────────────────
/**
 * Return the currently authenticated user's profile.
 * Requires the protect middleware.
 */
const getMe = async (req, res, next) => {
  try {
    // req.user is set by the protect middleware
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // If artisan, also fetch their artisan profile
    let artisanProfile = null;
    if (user.role === "artisan") {
      artisanProfile = await Artisan.findOne({ userId: user._id }).populate(
        "serviceIds",
        "name slug icon"
      );
    }

    res.json({
      success: true,
      user: user.toPublicJSON(),
      artisanProfile,
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  POST /api/auth/refresh-token
// ────────────────────────────────────────────────────
/**
 * Issue a fresh token for the currently authenticated user.
 * Useful when the client stores expiry and proactively refreshes.
 */
const refreshToken = async (req, res, next) => {
  try {
    const token = signToken(req.user._id);
    res.json({ success: true, token });
  } catch (err) {
    next(err);
  }
};

module.exports = { signup, login, getMe, refreshToken };
