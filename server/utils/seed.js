/**
 * utils/seed.js
 * ─────────────────────────────────────────────────────
 * Seeds the database with:
 *   - 10 FixNow service categories
 *   - 1 demo admin account
 *   - 3 demo artisans (with fully completed profiles)
 *   - 2 demo user accounts
 *
 * Run with:  npm run seed
 * To wipe:   npm run seed -- --wipe
 *
 * ⚠️  Only run in development. Uses MONGO_URI from .env.
 */

require("dotenv").config();
const mongoose = require("mongoose");

const User = require("../models/User");
const Artisan = require("../models/Artisan");
const Service = require("../models/Service");
const Booking = require("../models/Booking");

// ── Seed data ─────────────────────────────────────────

const SERVICES = [
  {
    name: "Electrical Work",
    slug: "electrical-work",
    description:
      "Wiring, installations, fault-finding and smart-home setups by certified electricians.",
    category: "Home Repair",
    icon: "bolt",
    basePriceFrom: 5000,
  },
  {
    name: "Plumbing",
    slug: "plumbing",
    description:
      "Pipe repairs, installations, leak detection and drainage solutions.",
    category: "Home Repair",
    icon: "plumbing",
    basePriceFrom: 4000,
  },
  {
    name: "Home Cleaning",
    slug: "home-cleaning",
    description:
      "Deep cleaning, regular maintenance and post-construction clean-ups.",
    category: "Cleaning",
    icon: "cleaning_services",
    basePriceFrom: 8000,
  },
  {
    name: "AC Repair & Installation",
    slug: "ac-repair-installation",
    description:
      "Air-conditioner servicing, gas recharge, installation and fault diagnosis.",
    category: "Appliance Repair",
    icon: "ac_unit",
    basePriceFrom: 6000,
  },
  {
    name: "Painting & Décor",
    slug: "painting-decor",
    description:
      "Interior and exterior painting, wallpaper fitting and decorative finishes.",
    category: "Home Improvement",
    icon: "format_paint",
    basePriceFrom: 10000,
  },
  {
    name: "Carpentry",
    slug: "carpentry",
    description:
      "Furniture making, door fitting, shelving and bespoke woodwork.",
    category: "Home Improvement",
    icon: "carpenter",
    basePriceFrom: 7000,
  },
  {
    name: "Appliance Repair",
    slug: "appliance-repair",
    description: "Washing machines, fridges, ovens and other home appliances.",
    category: "Appliance Repair",
    icon: "home_repair_service",
    basePriceFrom: 3500,
  },
  {
    name: "Generator Servicing",
    slug: "generator-servicing",
    description:
      "Maintenance, repairs and installation of residential generators.",
    category: "Home Repair",
    icon: "electrical_services",
    basePriceFrom: 5500,
  },
  {
    name: "Tiling & Flooring",
    slug: "tiling-flooring",
    description:
      "Floor and wall tile installation, grouting and vinyl/laminate fitting.",
    category: "Home Improvement",
    icon: "grid_4x4",
    basePriceFrom: 12000,
  },
  {
    name: "CCTV & Security",
    slug: "cctv-security",
    description:
      "CCTV camera installation, alarm systems and access control setup.",
    category: "Security",
    icon: "security",
    basePriceFrom: 15000,
  },
];

const ADMIN = {
  name: "FixNow Admin",
  email: "admin@fixnow.com",
  password: "Admin@12345",
  role: "admin",
  isVerified: true,
};

const DEMO_USERS = [
  {
    name: "Chidi Okonkwo",
    email: "chidi@demo.com",
    password: "Demo@12345",
    role: "user",
    phone: "+2348012345678",
  },
  {
    name: "Amara Nwosu",
    email: "amara@demo.com",
    password: "Demo@12345",
    role: "user",
    phone: "+2348087654321",
  },
];

const DEMO_ARTISANS = [
  {
    user: {
      name: "Emeka Obi",
      email: "emeka@demo.com",
      password: "Demo@12345",
      role: "artisan",
      phone: "+2348055550001",
      avatar:
        "https://api.dicebear.com/7.x/avataaars/svg?seed=emeka&backgroundColor=b6e3f4",
    },
    profile: {
      headline: "Master Electrician & Smart Home Specialist",
      bio: "10+ years wiring Lagos homes and commercial spaces. Certified by the Council for the Regulation of Engineering in Nigeria (COREN). Specialising in solar installations and smart-home automation.",
      primaryService: "Electrical Work",
      subSpecialties: [
        "Panel Upgrades",
        "Solar Installation",
        "Smart Home Wiring",
        "Generator Hook-ups",
      ],
      callOutFee: 3000,
      hourlyRate: 5000,
      averageRating: 4.9,
      totalReviews: 87,
      completedJobs: 213,
      isVerifiedPro: true,
      ninVerified: true,
      onboardingComplete: true,
      location: { city: "Lagos", state: "Lagos", country: "Nigeria" },
      availability: [
        { day: "Mon", startTime: "08:00", endTime: "18:00" },
        { day: "Tue", startTime: "08:00", endTime: "18:00" },
        { day: "Wed", startTime: "08:00", endTime: "18:00" },
        { day: "Thu", startTime: "08:00", endTime: "18:00" },
        { day: "Fri", startTime: "08:00", endTime: "17:00" },
        { day: "Sat", startTime: "09:00", endTime: "14:00" },
      ],
    },
  },
  {
    user: {
      name: "Fatima Adamu",
      email: "fatima@demo.com",
      password: "Demo@12345",
      role: "artisan",
      phone: "+2348055550002",
      avatar:
        "https://api.dicebear.com/7.x/avataaars/svg?seed=fatima&backgroundColor=ffdfbf",
    },
    profile: {
      headline: "Professional Deep-Clean Specialist",
      bio: "Founder of SparkleUp Cleaning Co. 7 years delivering spotless homes and offices across Victoria Island and Lekki. We bring eco-friendly products and attention to detail that turns houses into showrooms.",
      primaryService: "Home Cleaning",
      subSpecialties: [
        "Post-Construction Clean",
        "Move-In/Out Clean",
        "Deep Sanitisation",
        "Office Cleaning",
      ],
      callOutFee: 0,
      hourlyRate: 4500,
      averageRating: 4.8,
      totalReviews: 143,
      completedJobs: 389,
      isVerifiedPro: true,
      ninVerified: true,
      onboardingComplete: true,
      location: { city: "Lagos", state: "Lagos", country: "Nigeria" },
      availability: [
        { day: "Mon", startTime: "07:00", endTime: "17:00" },
        { day: "Tue", startTime: "07:00", endTime: "17:00" },
        { day: "Wed", startTime: "07:00", endTime: "17:00" },
        { day: "Thu", startTime: "07:00", endTime: "17:00" },
        { day: "Fri", startTime: "07:00", endTime: "17:00" },
        { day: "Sat", startTime: "08:00", endTime: "15:00" },
      ],
    },
  },
  {
    user: {
      name: "Tunde Bakare",
      email: "tunde@demo.com",
      password: "Demo@12345",
      role: "artisan",
      phone: "+2348055550003",
      avatar:
        "https://api.dicebear.com/7.x/avataaars/svg?seed=tunde&backgroundColor=d1f4e0",
    },
    profile: {
      headline: "AC & Refrigeration Engineer",
      bio: "IEC-certified HVAC technician with 12 years field experience. Servicing all major AC brands — LG, Samsung, Daikin, Midea. Fast diagnostics, genuine spare parts sourced directly from manufacturers.",
      primaryService: "AC Repair & Installation",
      subSpecialties: [
        "AC Installation",
        "Gas Recharge",
        "Inverter AC Setup",
        "Commercial HVAC",
      ],
      callOutFee: 2500,
      hourlyRate: 6000,
      averageRating: 4.7,
      totalReviews: 62,
      completedJobs: 178,
      isVerifiedPro: true,
      ninVerified: true,
      onboardingComplete: true,
      location: { city: "Abuja", state: "FCT", country: "Nigeria" },
      availability: [
        { day: "Mon", startTime: "09:00", endTime: "18:00" },
        { day: "Tue", startTime: "09:00", endTime: "18:00" },
        { day: "Wed", startTime: "09:00", endTime: "18:00" },
        { day: "Thu", startTime: "09:00", endTime: "18:00" },
        { day: "Fri", startTime: "09:00", endTime: "16:00" },
      ],
    },
  },
];

// ── Seeding function ──────────────────────────────────

const seed = async () => {
  try {
    console.log("\n🌱  Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅  Connected\n");

    // ── Wipe mode ─────────────────────────────────────
    const wipe = process.argv.includes("--wipe");
    if (wipe) {
      console.log("🗑️   Wiping existing data...");
      await Promise.all([
        User.deleteMany({}),
        Artisan.deleteMany({}),
        Service.deleteMany({}),
        Booking.deleteMany({}),
      ]);
      console.log("✅  All collections cleared\n");
    }

    // ── Services ──────────────────────────────────────
    console.log("📦  Seeding services...");
    const insertedServices = await Service.insertMany(SERVICES, {
      ordered: false,
    }).catch((e) => {
      // Ignore duplicate-key errors on re-runs (partial seed is fine)
      if (e.code === 11000) {
        console.log("   ⚠️  Some services already exist — skipping duplicates");
        return Service.find({});
      }
      throw e;
    });
    const services = Array.isArray(insertedServices)
      ? insertedServices
      : await Service.find({});
    console.log(`   ✅  ${services.length} services ready`);

    // ── Admin ─────────────────────────────────────────
    console.log("\n👤  Seeding admin account...");
    let admin = await User.findOne({ email: ADMIN.email });
    if (!admin) {
      admin = await User.create(ADMIN);
      console.log(`   ✅  Admin created: ${ADMIN.email}`);
    } else {
      console.log(`   ⚠️  Admin already exists — skipping`);
    }

    // ── Demo users ────────────────────────────────────
    console.log("\n👥  Seeding demo users...");
    for (const u of DEMO_USERS) {
      const exists = await User.findOne({ email: u.email });
      if (!exists) {
        await User.create(u);
        console.log(`   ✅  User created: ${u.email}`);
      } else {
        console.log(`   ⚠️  ${u.email} already exists — skipping`);
      }
    }

    // ── Demo artisans ─────────────────────────────────
    console.log("\n🔧  Seeding demo artisans...");
    for (const entry of DEMO_ARTISANS) {
      const existingUser = await User.findOne({ email: entry.user.email });

      let artisanUser;
      if (!existingUser) {
        artisanUser = await User.create(entry.user);
        console.log(`   ✅  Artisan user created: ${entry.user.email}`);
      } else {
        artisanUser = existingUser;
        console.log(`   ⚠️  ${entry.user.email} already exists — skipping user`);
      }

      // Link to matching service documents
      const matchingService = services.find(
        (s) => s.name === entry.profile.primaryService
      );
      const serviceIds = matchingService ? [matchingService._id] : [];

      const existingArtisan = await Artisan.findOne({ userId: artisanUser._id });
      if (!existingArtisan) {
        await Artisan.create({
          userId: artisanUser._id,
          serviceIds,
          ...entry.profile,
        });
        console.log(`   ✅  Artisan profile created for ${entry.user.name}`);
      } else {
        console.log(`   ⚠️  Artisan profile for ${entry.user.name} already exists — skipping`);
      }
    }

    // ── Summary ───────────────────────────────────────
    console.log("\n─────────────────────────────────────────────────");
    console.log("🎉  Seed complete!\n");
    console.log("📋  Demo credentials:");
    console.log(`   Admin  :  ${ADMIN.email}  /  ${ADMIN.password}`);
    DEMO_USERS.forEach((u) =>
      console.log(`   User   :  ${u.email}  /  ${u.password}`)
    );
    DEMO_ARTISANS.forEach((a) =>
      console.log(`   Artisan:  ${a.user.email}  /  ${a.user.password}`)
    );
    console.log("─────────────────────────────────────────────────\n");
  } catch (err) {
    console.error("❌  Seed failed:", err.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("🔌  Disconnected from MongoDB");
  }
};

seed();
