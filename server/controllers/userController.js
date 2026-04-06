/**
 * controllers/userController.js
 * ─────────────────────────────────────────────────────
 * Manages the authenticated user's own profile.
 * Admin endpoints for user management are also included.
 */

const User = require("../models/User");
const Artisan = require("../models/Artisan");
const Booking = require("../models/Booking");

// ────────────────────────────────────────────────────
//  GET /api/users/profile
// ────────────────────────────────────────────────────
/**
 * Return full profile of the logged-in user.
 * If the user is an artisan, includes their artisan profile too.
 */
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    let artisanProfile = null;
    if (user.role === "artisan") {
      artisanProfile = await Artisan.findOne({ userId: user._id }).populate(
        "serviceIds",
        "name slug icon"
      );
    }

    res.json({
      success: true,
      data: {
        ...user.toPublicJSON(),
        artisanProfile,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  PUT /api/users/profile
// ────────────────────────────────────────────────────
/**
 * Update the logged-in user's own profile (name, phone, avatar, address).
 * Does NOT allow changing email or role via this endpoint.
 *
 * Body: { name?, phone?, avatar?, address? }
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, avatar, address } = req.body;

    // Build update object — only include provided fields
    const updates = {};
    if (name !== undefined) updates.name = name.trim();
    if (phone !== undefined) updates.phone = phone;
    if (avatar !== undefined) updates.avatar = avatar;
    if (address !== undefined) updates.address = address;

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    res.json({
      success: true,
      message: "Profile updated",
      data: user.toPublicJSON(),
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  PUT /api/users/password
// ────────────────────────────────────────────────────
/**
 * Change password.
 * Requires the current password for verification.
 *
 * Body: { currentPassword, newPassword }
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(422).json({
        success: false,
        message: "Both currentPassword and newPassword are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(422).json({
        success: false,
        message: "New password must be at least 6 characters",
      });
    }

    // Fetch with password (select: false on model)
    const user = await User.findById(req.user._id).select("+password");

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Current password is incorrect" });
    }

    user.password = newPassword; // pre-save hook hashes it
    await user.save();

    res.json({ success: true, message: "Password changed successfully" });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  GET /api/users/dashboard
// ────────────────────────────────────────────────────
/**
 * Return summary stats for the user's dashboard:
 * total bookings, active bookings, completed, etc.
 */
const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [total, pending, confirmed, inProgress, completed, cancelled] =
      await Promise.all([
        Booking.countDocuments({ userId }),
        Booking.countDocuments({ userId, status: "pending" }),
        Booking.countDocuments({ userId, status: "confirmed" }),
        Booking.countDocuments({ userId, status: "in_progress" }),
        Booking.countDocuments({ userId, status: "completed" }),
        Booking.countDocuments({ userId, status: "cancelled" }),
      ]);

    // Most recent 3 bookings for the home-screen activity feed
    const recentBookings = await Booking.find({ userId })
      .populate({
        path: "artisanId",
        populate: { path: "userId", select: "name avatar" },
      })
      .populate("serviceId", "name icon")
      .sort({ createdAt: -1 })
      .limit(3);

    res.json({
      success: true,
      data: {
        stats: { total, pending, confirmed, inProgress, completed, cancelled },
        recentBookings,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  GET /api/users  (admin only)
// ────────────────────────────────────────────────────
/**
 * List all users. Paginated. Admin only.
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { role, q, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (q) {
      filter.$or = [
        { name: { $regex: new RegExp(q, "i") } },
        { email: { $regex: new RegExp(q, "i") } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true,
      count: users.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: users.map((u) => u.toPublicJSON()),
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  PATCH /api/users/:id/deactivate  (admin only)
// ────────────────────────────────────────────────────
/**
 * Toggle a user's isActive flag. Admin only.
 */
const toggleUserActive = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.isActive ? "activated" : "deactivated"}`,
      isActive: user.isActive,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getDashboard,
  getAllUsers,
  toggleUserActive,
};
