/**
 * Error carrying an HTTP status code. Throw it from controllers and services;
 * the central error handler turns it into a JSON response.
 *
 * `extra` is merged into the response body (for example `{ isVerified: false }`).
 */
class ApiError extends Error {
  constructor(statusCode, message, extra = undefined) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.extra = extra;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(message, extra) {
    return new ApiError(400, message, extra);
  }
  static unauthorized(message = "Not authorized", extra) {
    return new ApiError(401, message, extra);
  }
  static forbidden(message = "Not authorized", extra) {
    return new ApiError(403, message, extra);
  }
  static notFound(message = "Resource not found") {
    return new ApiError(404, message);
  }
}

module.exports = ApiError;
