const rateLimit = require("express-rate-limit");
const { env } = require("../config/env");

/** Builds a rate limiter with the project's standard headers and window. */
const createRateLimiter = ({ max, message, windowMs = env.rateLimit.windowMs }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message,
  });

const apiLimiter = createRateLimiter({
  max: env.rateLimit.max,
  message: "Too many requests from this IP, please try again after 15 minutes",
});

const authLimiter = createRateLimiter({
  max: env.rateLimit.authMax,
  message:
    "Too many login/register attempts, please try again after 15 minutes",
});

module.exports = { createRateLimiter, apiLimiter, authLimiter };
