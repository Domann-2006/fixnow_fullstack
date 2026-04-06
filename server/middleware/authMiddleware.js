/**
 * middleware/authMiddleware.js
 * ─────────────────────────────────────────────────────
 * Verifies the JWT from the Authorization header and attaches
 * the decoded user object to req.user.
 *
 * Usage:
 *   router.get('/protected', protect, handler)
 *   router.get('/admin-only', protect, authorize('admin'), handler)
 */

const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * protect — requires a valid JWT
 * Sets req.user to the full User document (password excluded).
 */
const protect = async (req, res, next) => {
  let token;

  // Support "Authorization: Bearer <token>"
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Not authorised — no token provided",
    });
  }

  try {
    // Verify signature and expiry
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch fresh user data (catches disabled/deleted accounts)
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Not authorised — user no longer exists",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    // Distinguish between expired and invalid tokens for better UX
    const message =
      err.name === "TokenExpiredError"
        ? "Session expired — please log in again"
        : "Not authorised — invalid token";

    return res.status(401).json({ success: false, message });
  }
};

/**
 * authorize(...roles) — role-based gate
 * Must be used AFTER protect.
 *
 * Example: authorize('admin', 'artisan')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not permitted to access this resource`,
      });
    }
    next();
  };
};

/**
 * optionalAuth — attaches req.user if a valid token is present,
 * but doesn't block the request if there isn't one.
 * Useful for public endpoints that behave differently for logged-in users.
 */
const optionalAuth = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) return next(); // anonymous request — continue

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-password");
  } catch {
    // Invalid token — treat as anonymous
  }

  next();
};

module.exports = { protect, authorize, optionalAuth };
