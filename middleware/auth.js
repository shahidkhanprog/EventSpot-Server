const { verifyToken } = require("../utils/jwt");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

/**
 * Requires a valid "Authorization: Bearer <token>" header and attaches the
 * user (without password) to `req.user`.
 */
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer")) {
    throw ApiError.unauthorized("Not authorized, no token");
  }

  const decoded = verifyToken(header.split(" ")[1]);
  if (!decoded) throw ApiError.unauthorized("Not authorized, token failed");

  const user = await User.findById(decoded.id).select("-password");
  if (!user) throw ApiError.unauthorized("User not found");

  // A deactivated account loses access immediately, even with a valid token.
  if (user.isActive === false) {
    throw ApiError.forbidden(
      "Account is deactivated. Please contact administrator."
    );
  }

  req.user = user;
  next();
});

/**
 * Attaches `req.user` when a valid token is supplied but never rejects the
 * request. For public routes that show extra data to signed-in users.
 */
const optionalAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer")) {
    const decoded = verifyToken(header.split(" ")[1]);
    if (decoded) {
      const user = await User.findById(decoded.id).select("-password");
      if (user && user.isActive !== false) req.user = user;
    }
  }
  next();
});

/** Restricts a route to the given roles. Use after `protect`. */
const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized("Not authorized"));

    if (!roles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `User role '${req.user.role}' is not authorized to access this route`
        )
      );
    }
    next();
  };

module.exports = { protect, optionalAuth, authorize };
