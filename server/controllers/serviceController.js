/**
 * controllers/serviceController.js
 * ─────────────────────────────────────────────────────
 * CRUD for service categories.
 * Public read endpoints — no auth required.
 * Create/Update/Delete locked to admin role.
 *
 * Maps to the browse_services_1/2 screens.
 */

const Service = require("../models/Service");
const Artisan = require("../models/Artisan");

// ────────────────────────────────────────────────────
//  GET /api/services
// ────────────────────────────────────────────────────
/**
 * Return all active services.
 * Supports optional ?category= filter and ?q= text search.
 */
const getServices = async (req, res, next) => {
  try {
    const { category, q, limit = 50, page = 1 } = req.query;

    // ── Build filter ──────────────────────────────────
    const filter = { isActive: true };

    if (category) {
      filter.category = { $regex: new RegExp(category, "i") };
    }

    if (q) {
      filter.$or = [
        { name: { $regex: new RegExp(q, "i") } },
        { description: { $regex: new RegExp(q, "i") } },
        { category: { $regex: new RegExp(q, "i") } },
      ];
    }

    // ── Pagination ────────────────────────────────────
    const skip = (Number(page) - 1) * Number(limit);
    const total = await Service.countDocuments(filter);
    const services = await Service.find(filter)
      .sort({ name: 1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true,
      count: services.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: services,
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  GET /api/services/:id
// ────────────────────────────────────────────────────
/**
 * Return a single service with a sample of its artisans.
 */
const getService = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id);

    if (!service || !service.isActive) {
      return res
        .status(404)
        .json({ success: false, message: "Service not found" });
    }

    // Attach a preview list of available artisans for this service
    const artisans = await Artisan.find({
      serviceIds: service._id,
      isAvailable: true,
      onboardingComplete: true,
    })
      .populate("userId", "name avatar")
      .sort({ averageRating: -1 })
      .limit(6);

    res.json({
      success: true,
      data: service,
      featuredArtisans: artisans,
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  GET /api/services/categories
// ────────────────────────────────────────────────────
/**
 * Return the distinct list of categories for the filter bar.
 */
const getCategories = async (req, res, next) => {
  try {
    const categories = await Service.distinct("category", { isActive: true });
    res.json({ success: true, data: categories.sort() });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  POST /api/services  (admin only)
// ────────────────────────────────────────────────────
const createService = async (req, res, next) => {
  try {
    const { name, description, category, icon, basePriceFrom } = req.body;

    const service = await Service.create({
      name,
      description,
      category,
      icon,
      basePriceFrom,
    });

    res.status(201).json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  PUT /api/services/:id  (admin only)
// ────────────────────────────────────────────────────
const updateService = async (req, res, next) => {
  try {
    const service = await Service.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!service) {
      return res
        .status(404)
        .json({ success: false, message: "Service not found" });
    }

    res.json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  DELETE /api/services/:id  (admin only — soft delete)
// ────────────────────────────────────────────────────
const deleteService = async (req, res, next) => {
  try {
    const service = await Service.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!service) {
      return res
        .status(404)
        .json({ success: false, message: "Service not found" });
    }

    res.json({ success: true, message: "Service deactivated" });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getServices,
  getService,
  getCategories,
  createService,
  updateService,
  deleteService,
};
