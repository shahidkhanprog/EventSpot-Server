const ApiError = require("../utils/ApiError");
const { env } = require("../config/env");

/** Turns known library errors into ApiError instances. */
const normalizeError = (err) => {
  if (err instanceof ApiError) return err;

  if (err.name === "CastError") {
    return new ApiError(404, "Resource not found");
  }

  if (err.code === 11000) {
    const keys = Object.keys(err.keyPattern || {});
    const message =
      keys.includes("venue") && keys.includes("eventDate")
        ? "This date is already booked"
        : keys.includes("email")
          ? "User already exists"
          : "Duplicate field value entered";
    return new ApiError(400, message);
  }

  if (err.name === "ValidationError") {
    const message = Object.values(err.errors)
      .map((item) => item.message)
      .join(", ");
    return new ApiError(400, message);
  }

  // Malformed JSON bodies, oversized payloads and similar client errors
  if (err.status >= 400 && err.status < 500) {
    return new ApiError(err.status, err.message);
  }

  // Upload problems raised by multer
  if (err.name === "MulterError") {
    return new ApiError(400, err.message);
  }

  return err;
};

const errorHandler = (err, req, res, next) => {
  const error = normalizeError(err);
  const statusCode = error.statusCode || 500;

  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({
    success: false,
    message: error.message || "Server Error",
    ...(error.extra || {}),
    ...(env.isDevelopment && statusCode >= 500 ? { stack: err.stack } : {}),
  });
};

const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

module.exports = errorHandler;
module.exports.notFound = notFound;
