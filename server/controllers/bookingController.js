/**
 * controllers/bookingController.js
 * ─────────────────────────────────────────────────────
 * Handles the full booking lifecycle:
 *  1. Customer creates a booking      POST /bookings
 *  2. Customer views their bookings   GET  /bookings/user
 *  3. Artisan views their bookings    GET  /bookings/artisan
 *  4. Artisan confirms / rejects      PATCH /bookings/:id/status
 *  5. Either party cancels            PATCH /bookings/:id/cancel
 *  6. Customer leaves a review        POST  /bookings/:id/review
 *
 * Maps to the booking_details screen (step 2 of 4 in the UI).
 */

const Booking = require("../models/Booking");
const Artisan = require("../models/Artisan");
const Service = require("../models/Service");

// ────────────────────────────────────────────────────
//  POST /api/bookings
// ────────────────────────────────────────────────────
/**
 * Create a new booking.
 *
 * Body:
 * {
 *   artisanId,
 *   serviceId,
 *   scheduledDate,   // ISO date string  e.g. "2025-07-15"
 *   timeSlot,        // "Morning (8am – 12pm)"
 *   address:  { street, city, state },
 *   notes,
 *   estimatedHours   // default 1
 * }
 */
const createBooking = async (req, res, next) => {
  try {
    const {
      artisanId,
      serviceId,
      scheduledDate,
      timeSlot,
      address,
      notes,
      estimatedHours = 1,
    } = req.body;

    // ── Validate artisan exists and is available ──────
    const artisan = await Artisan.findById(artisanId);
    if (!artisan) {
      return res
        .status(404)
        .json({ success: false, message: "Artisan not found" });
    }

    if (!artisan.isAvailable) {
      return res.status(409).json({
        success: false,
        message: "This artisan is currently unavailable",
      });
    }

    // ── Validate service exists ───────────────────────
    const service = await Service.findById(serviceId);
    if (!service) {
      return res
        .status(404)
        .json({ success: false, message: "Service not found" });
    }

    // ── Check for scheduling conflicts for this artisan ─
    const conflictingBooking = await Booking.findOne({
      artisanId,
      scheduledDate: new Date(scheduledDate),
      timeSlot,
      status: { $in: ["pending", "confirmed"] },
    });

    if (conflictingBooking) {
      return res.status(409).json({
        success: false,
        message:
          "This artisan already has a booking at that date and time slot. Please choose a different slot.",
      });
    }

    // ── Calculate price estimate ──────────────────────
    const callOutFee = artisan.callOutFee || 0;
    const hourlyRate = artisan.hourlyRate || 0;
    const totalEstimate = callOutFee + hourlyRate * Number(estimatedHours);

    // ── Create booking ────────────────────────────────
    const booking = await Booking.create({
      userId: req.user._id,
      artisanId,
      serviceId,
      serviceName: service.name,
      scheduledDate: new Date(scheduledDate),
      timeSlot,
      address: address || {},
      notes: notes || "",
      estimatedHours: Number(estimatedHours),
      callOutFee,
      hourlyRate,
      totalEstimate,
      status: "pending",
    });

    // ── Populate for the response ─────────────────────
    await booking.populate([
      { path: "artisanId", populate: { path: "userId", select: "name avatar" } },
      { path: "serviceId", select: "name slug icon" },
    ]);

    res.status(201).json({
      success: true,
      message: "Booking created — awaiting artisan confirmation",
      data: booking,
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  GET /api/bookings/user
// ────────────────────────────────────────────────────
/**
 * Return all bookings made by the currently logged-in user.
 * Supports optional ?status= filter.
 */
const getUserBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const filter = { userId: req.user._id };
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Booking.countDocuments(filter);

    const bookings = await Booking.find(filter)
      .populate({
        path: "artisanId",
        populate: { path: "userId", select: "name avatar phone" },
      })
      .populate("serviceId", "name slug icon")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true,
      count: bookings.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: bookings,
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  GET /api/bookings/artisan
// ────────────────────────────────────────────────────
/**
 * Return all bookings assigned to the currently logged-in artisan.
 * Requires role === 'artisan'.
 */
const getArtisanBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    // Find the Artisan document that belongs to this user
    const artisan = await Artisan.findOne({ userId: req.user._id });
    if (!artisan) {
      return res
        .status(404)
        .json({ success: false, message: "Artisan profile not found" });
    }

    const filter = { artisanId: artisan._id };
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Booking.countDocuments(filter);

    const bookings = await Booking.find(filter)
      .populate("userId", "name avatar phone email")
      .populate("serviceId", "name slug icon")
      .sort({ scheduledDate: 1 }) // artisans see upcoming jobs first
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true,
      count: bookings.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: bookings,
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  GET /api/bookings/:id
// ────────────────────────────────────────────────────
/**
 * Return a single booking.
 * Accessible by the booking's user OR the assigned artisan.
 */
const getBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate({
        path: "artisanId",
        populate: { path: "userId", select: "name avatar phone email" },
      })
      .populate("userId", "name avatar phone email")
      .populate("serviceId", "name slug icon");

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    // ── Access control ────────────────────────────────
    const artisanDoc = await Artisan.findOne({ userId: req.user._id });
    const isOwner = booking.userId._id.toString() === req.user._id.toString();
    const isAssignedArtisan =
      artisanDoc &&
      booking.artisanId._id.toString() === artisanDoc._id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAssignedArtisan && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Not authorised to view this booking",
      });
    }

    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  PATCH /api/bookings/:id/status
// ────────────────────────────────────────────────────
/**
 * Artisan (or admin) updates a booking's status.
 *
 * Allowed transitions:
 *   pending      → confirmed | cancelled
 *   confirmed    → in_progress | cancelled
 *   in_progress  → completed
 *
 * Body: { status }
 */
const updateBookingStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const VALID_STATUSES = [
      "confirmed",
      "in_progress",
      "completed",
      "cancelled",
    ];
    if (!VALID_STATUSES.includes(status)) {
      return res
        .status(422)
        .json({ success: false, message: `Invalid status: ${status}` });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    // ── Only the assigned artisan or admin can update ─
    const artisanDoc = await Artisan.findOne({ userId: req.user._id });
    const isAssignedArtisan =
      artisanDoc &&
      booking.artisanId.toString() === artisanDoc._id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isAssignedArtisan && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only the assigned artisan can update this booking",
      });
    }

    // ── Validate transition ───────────────────────────
    const transitions = {
      pending: ["confirmed", "cancelled"],
      confirmed: ["in_progress", "cancelled"],
      in_progress: ["completed"],
    };

    const allowed = transitions[booking.status] || [];
    if (!allowed.includes(status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot move from '${booking.status}' to '${status}'`,
      });
    }

    booking.status = status;

    // ── If completed: increment artisan job count ─────
    if (status === "completed") {
      await Artisan.findByIdAndUpdate(booking.artisanId, {
        $inc: { completedJobs: 1 },
      });
    }

    await booking.save();

    res.json({
      success: true,
      message: `Booking ${status}`,
      data: { _id: booking._id, status: booking.status },
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  PATCH /api/bookings/:id/cancel
// ────────────────────────────────────────────────────
/**
 * Either the user or the artisan can cancel a booking
 * (as long as it's still pending or confirmed).
 *
 * Body: { reason? }
 */
const cancelBooking = async (req, res, next) => {
  try {
    const { reason } = req.body;

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    // ── Determine who is cancelling ───────────────────
    const artisanDoc = await Artisan.findOne({ userId: req.user._id });
    const isOwner =
      booking.userId.toString() === req.user._id.toString();
    const isAssignedArtisan =
      artisanDoc &&
      booking.artisanId.toString() === artisanDoc._id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAssignedArtisan && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Not authorised to cancel this booking",
      });
    }

    // ── Can only cancel non-terminal bookings ─────────
    if (["completed", "cancelled"].includes(booking.status)) {
      return res.status(409).json({
        success: false,
        message: `Booking is already ${booking.status}`,
      });
    }

    booking.status = "cancelled";
    booking.cancelledBy = isAdmin ? "admin" : isOwner ? "user" : "artisan";
    booking.cancellationReason = reason || null;
    await booking.save();

    res.json({
      success: true,
      message: "Booking cancelled",
      data: { _id: booking._id, status: booking.status },
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  POST /api/bookings/:id/review
// ────────────────────────────────────────────────────
/**
 * Customer submits a star rating + comment after job completion.
 * Recalculates the artisan's average rating.
 *
 * Body: { rating (1-5), comment }
 */
const submitReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res
        .status(422)
        .json({ success: false, message: "Rating must be between 1 and 5" });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    // ── Only the booking owner can review ─────────────
    if (booking.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the customer can leave a review",
      });
    }

    if (booking.status !== "completed") {
      return res.status(409).json({
        success: false,
        message: "You can only review a completed booking",
      });
    }

    if (booking.review.rating) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this booking",
      });
    }

    // ── Save review on booking ────────────────────────
    booking.review = { rating, comment: comment || "", createdAt: new Date() };
    await booking.save();

    // ── Recalculate artisan average rating ────────────
    const artisan = await Artisan.findById(booking.artisanId);
    if (artisan) {
      const allReviews = await Booking.find({
        artisanId: artisan._id,
        "review.rating": { $ne: null },
      }).select("review.rating");

      const totalRatings = allReviews.length;
      const sumRatings = allReviews.reduce(
        (sum, b) => sum + b.review.rating,
        0
      );

      artisan.averageRating =
        totalRatings > 0
          ? Math.round((sumRatings / totalRatings) * 10) / 10
          : 0;
      artisan.totalReviews = totalRatings;
      await artisan.save();
    }

    res.json({
      success: true,
      message: "Review submitted — thank you!",
      data: booking.review,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createBooking,
  getUserBookings,
  getArtisanBookings,
  getBooking,
  updateBookingStatus,
  cancelBooking,
  submitReview,
};
