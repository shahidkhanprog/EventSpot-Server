/**
 * Single place where environment variables are read, defaulted and checked.
 * Import `env` instead of touching `process.env` elsewhere.
 */
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const toInt = (value, fallback) => {
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const toList = (value) =>
  (value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const nodeEnv = process.env.NODE_ENV || "development";

// Origins that were allowed before configuration moved to the environment.
// Prefer setting CLIENT_URL / CORS_ORIGINS and removing this default.
const LEGACY_ORIGINS = ["https://eventspot-jet.vercel.app/"];

const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  isDevelopment: nodeEnv === "development",
  port: toInt(process.env.PORT, 5000),

  mongoUri: process.env.MONGODB_URI,

  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "30d",
  resetTokenExpiresIn: "15m",

  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  corsOrigins: [
    ...new Set(
      [
        process.env.CLIENT_URL,
        ...toList(process.env.CORS_ORIGINS),
        "http://localhost:5173",
        ...LEGACY_ORIGINS,
      ].filter(Boolean)
    ),
  ],

  rateLimit: {
    windowMs: toInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    max: toInt(process.env.RATE_LIMIT_MAX, 100),
    authMax: toInt(process.env.AUTH_RATE_LIMIT_MAX, 100),
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    rootFolder: process.env.CLOUDINARY_FOLDER || "eventspot",
  },

  email: {
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port: toInt(process.env.EMAIL_PORT, 587),
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
    fromName: process.env.EMAIL_FROM_NAME || "EventSpot Support",
    // Set EMAIL_TLS_REJECT_UNAUTHORIZED=false only for SMTP servers with
    // self-signed certificates.
    rejectUnauthorized: process.env.EMAIL_TLS_REJECT_UNAUTHORIZED !== "false",
  },

  brand: {
    name: "EventSpot",
  },
};

/** Fails fast at startup when a required variable is missing. */
const assertRequiredEnv = () => {
  const missing = [];
  if (!env.mongoUri) missing.push("MONGODB_URI");
  if (!env.jwtSecret) missing.push("JWT_SECRET");
  if (missing.length) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`
    );
  }
};

module.exports = { env, assertRequiredEnv };
