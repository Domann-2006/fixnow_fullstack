/**
 * controllers/artisanController.js
 * ─────────────────────────────────────────────────────
 * Public reads (GET /artisans, GET /artisans/:id) are open.
 * Onboarding (PUT /artisans/onboarding) requires auth + artisan role.
 *
 * Corresponds to: select_artisan_1/2, artisan_profile_1/2,
 *                 artisan_signup_1/2 screens.
 */

const Artisan = require("../models/Artisan");
const User = require("../models/User");

// ────────────────────────────────────────────────────
//  GET /api/artisans
// ────────────────────────────────────────────────────
/**
 * List artisans with optional filtering.
 *
 * Query params:
 *   service   — service name or id
 *   city      — location filter
 *   rating    — minimum average rating (e.g. 4)
 *   available — "true" | "false"
 *   q         — text search on name / bio
 *   sort      — "rating" | "jobs" | "price_asc" | "price_desc"
 *   page, limit
 */
const getArtisans = async (req, res, next) => {
  try {
    const {
      service,
      city,
      rating,
      available,
      q,
      sort = "rating",
      page = 1,
      limit = 12,
    } = req.query;

    // ── Build filter ──────────────────────────────────
    const filter = { onboardingComplete: true };

    if (service) {
      // Accept a service name (partial match) or ObjectId
      if (service.match(/^[0-9a-fA-F]{24}$/)) {
        filter.serviceIds = service;
      } else {
        filter.primaryService = { $regex: new RegExp(service, "i") };
      }
    }

    if (city) {
      filter["location.city"] = { $regex: new RegExp(city, "i") };
    }

    if (rating) {
      filter.averageRating = { $gte: Number(rating) };
    }

    if (available === "true") filter.isAvailable = true;
    if (available === "false") filter.isAvailable = false;

    // ── Sort ──────────────────────────────────────────
    const sortMap = {
      rating: { averageRating: -1 },
      jobs: { completedJobs: -1 },
      price_asc: { callOutFee: 1 },
      price_desc: { callOutFee: -1 },
    };
    const sortObj = sortMap[sort] || { averageRating: -1 };

    // ── Text search across joined User name field requires aggregation ──
    // For simplicity we filter by artisan fields; name search below.
    const skip = (Number(page) - 1) * Number(limit);

    let query = Artisan.find(filter)
      .populate("userId", "name avatar email phone")
      .populate("serviceIds", "name slug icon")
      .sort(sortObj)
      .skip(skip)
      .limit(Number(limit));

    let [artisans, total] = await Promise.all([
      query,
      Artisan.countDocuments(filter),
    ]);

    // ── Post-fetch: text search on user name / bio ────
    if (q) {
      const re = new RegExp(q, "i");
      artisans = artisans.filter(
        (a) =>
          re.test(a.userId?.name) ||
          re.test(a.bio) ||
          re.test(a.headline) ||
          re.test(a.primaryService)
      );
    }

    res.json({
      success: true,
      count: artisans.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: artisans,
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  GET /api/artisans/:id
// ────────────────────────────────────────────────────
/**
 * Return a single artisan's full public profile.
 * Maps to the artisan_profile screen.
 */
const getArtisan = async (req, res, next) => {
  try {
    const artisan = await Artisan.findById(req.params.id)
      .populate("userId", "name avatar email phone")
      .populate("serviceIds", "name slug icon category");

    if (!artisan) {
      return res
        .status(404)
        .json({ success: false, message: "Artisan not found" });
    }

    res.json({ success: true, data: artisan });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  GET /api/artisans/me
// ────────────────────────────────────────────────────
/**
 * Return the artisan profile of the currently logged-in artisan.
 * Requires protect + artisan role.
 */
const getMyArtisanProfile = async (req, res, next) => {
  try {
    const artisan = await Artisan.findOne({ userId: req.user._id })
      .populate("userId", "name avatar email phone")
      .populate("serviceIds", "name slug icon category");

    if (!artisan) {
      return res
        .status(404)
        .json({ success: false, message: "Artisan profile not found" });
    }

    res.json({ success: true, data: artisan });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  PUT /api/artisans/onboarding
// ────────────────────────────────────────────────────
/**
 * Multi-step artisan onboarding.
 * Mirrors the 5-step flow in artisan_signup_1 / artisan_signup_2.
 *
 * Body shape varies by step:
 *
 * Step 1 — Personal Info
 *   { step: 1, headline, bio, location: { city, state } }
 *
 * Step 2 — NIN Verification
 *   { step: 2, ninNumber }
 *
 * Step 3 — Skill Selection
 *   { step: 3, primaryService, subSpecialties, serviceIds,
 *             callOutFee, hourlyRate }
 *
 * Step 4 — Availability
 *   { step: 4, availability: [{ day, startTime, endTime }] }
 *
 * Step 5 — Portfolio upload (files handled by multer, URLs in body)
 *   { step: 5, portfolio: [{ imageUrl, caption }] }
 */
const updateOnboarding = async (req, res, next) => {
  try {
    const artisan = await Artisan.findOne({ userId: req.user._id });

    if (!artisan) {
      return res
        .status(404)
        .json({ success: false, message: "Artisan profile not found" });
    }

    const { step } = req.body;

    // ── Apply the step-specific fields ────────────────
    switch (Number(step)) {
      case 1: {
        const { headline, bio, location } = req.body;
        if (headline !== undefined) artisan.headline = headline;
        if (bio !== undefined) artisan.bio = bio;
        if (location) {
          artisan.location.city = location.city || artisan.location.city;
          artisan.location.state = location.state || artisan.location.state;
        }
        artisan.onboardingStep = Math.max(artisan.onboardingStep, 2);
        break;
      }
      case 2: {
        const { ninNumber } = req.body;
        if (!ninNumber) {
          return res.status(422).json({
            success: false,
            message: "NIN number is required",
          });
        }
        artisan.ninNumber = ninNumber;
        artisan.ninVerified = true; // in production: trigger a real NIN check
        artisan.onboardingStep = Math.max(artisan.onboardingStep, 3);
        break;
      }
      case 3: {
        const {
          primaryService,
          subSpecialties,
          serviceIds,
          callOutFee,
          hourlyRate,
        } = req.body;
        if (primaryService) artisan.primaryService = primaryService;
        if (subSpecialties) artisan.subSpecialties = subSpecialties;
        if (serviceIds) artisan.serviceIds = serviceIds;
        if (callOutFee !== undefined) artisan.callOutFee = Number(callOutFee);
        if (hourlyRate !== undefined) artisan.hourlyRate = Number(hourlyRate);
        artisan.onboardingStep = Math.max(artisan.onboardingStep, 4);
        break;
      }
      case 4: {
        const { availability } = req.body;
        if (availability) artisan.availability = availability;
        artisan.onboardingStep = Math.max(artisan.onboardingStep, 5);
        break;
      }
      case 5: {
        const { portfolio } = req.body;
        if (portfolio) artisan.portfolio = portfolio;
        artisan.onboardingStep = 5;
        artisan.onboardingComplete = true; // all steps done ✓
        break;
      }
      default:
        return res
          .status(422)
          .json({ success: false, message: "Invalid onboarding step" });
    }

    await artisan.save();

    res.json({
      success: true,
      message: `Step ${step} saved`,
      data: {
        onboardingStep: artisan.onboardingStep,
        onboardingComplete: artisan.onboardingComplete,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ────────────────────────────────────────────────────
//  PUT /api/artisans/availability
// ────────────────────────────────────────────────────
/**
 * Toggle the artisan's live availability flag.
 */
const toggleAvailability = async (req, res, next) => {
  try {
    const artisan = await Artisan.findOne({ userId: req.user._id });

    if (!artisan) {
      return res
        .status(404)
        .json({ success: false, message: "Artisan profile not found" });
    }

    artisan.isAvailable = !artisan.isAvailable;
    await artisan.save();

    res.json({
      success: true,
      message: `You are now ${artisan.isAvailable ? "available" : "unavailable"}`,
      isAvailable: artisan.isAvailable,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getArtisans,
  getArtisan,
  getMyArtisanProfile,
  updateOnboarding,
  toggleAvailability,
};
