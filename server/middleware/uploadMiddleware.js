/**
 * middleware/uploadMiddleware.js
 * ─────────────────────────────────────────────────────
 * Multer configuration for handling file uploads.
 * Used by the artisan onboarding step 5 (portfolio upload).
 *
 * Files are saved to /uploads on disk.
 * In production, swap diskStorage for an S3 / Cloudinary adapter.
 */

const multer = require("multer");
const path = require("path");
const fs = require("fs");

// ── Ensure upload directory exists ────────────────────
const UPLOAD_DIR = path.join(__dirname, "../uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ── Storage engine ────────────────────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    // e.g. portfolio-1720000000000-image.jpg
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `portfolio-${uniqueSuffix}${ext}`);
  },
});

// ── File type filter ──────────────────────────────────
const fileFilter = (_req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp/;
  const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = allowed.test(file.mimetype);

  if (extOk && mimeOk) {
    cb(null, true);
  } else {
    cb(
      new Error("Only JPEG, PNG and WebP images are allowed"),
      false
    );
  }
};

// ── Export configured multer instance ─────────────────
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per file
    files: 10,                  // max 10 portfolio images
  },
});

module.exports = upload;
