/**
 * models/User.js
 * ─────────────────────────────────────────────────────
 * Core user account document.
 * Both regular customers and artisans start as a User.
 * When role === 'artisan' an Artisan document is also created
 * and linked via userId.
 */

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    // ── Identity ──────────────────────────────────────
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [80, "Name must be at most 80 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },

    phone: {
      type: String,
      trim: true,
      default: null,
    },

    // ── Auth ──────────────────────────────────────────
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // never returned in queries by default
    },

    // ── Role & status ─────────────────────────────────
    role: {
      type: String,
      enum: ["user", "artisan", "admin"],
      default: "user",
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // ── Profile ───────────────────────────────────────
    avatar: {
      type: String, // URL to profile picture
      default: null,
    },

    address: {
      street: String,
      city: String,
      state: String,
      country: { type: String, default: "Nigeria" },
    },

    // ── Password reset ────────────────────────────────
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
  },
  {
    timestamps: true, // adds createdAt & updatedAt
  }
);

// ── Indexes ───────────────────────────────────────────
// email index is created automatically via unique: true
userSchema.index({ role: 1 });

// ── Pre-save hook: hash password ──────────────────────
userSchema.pre("save", async function (next) {
  // Only hash if the password field was modified
  if (!this.isModified("password")) return next();

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ── Instance method: compare password ────────────────
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ── Instance method: safe public representation ───────
userSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.__v;
  return obj;
};

const User = mongoose.model("User", userSchema);
module.exports = User;
