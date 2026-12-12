/**
 * Shared domain constants. Models, middleware and controllers all read from
 * here so values such as roles and statuses are defined exactly once.
 */
const ROLES = Object.freeze({
  CUSTOMER: "customer",
  OWNER: "owner",
  ADMIN: "admin",
});

/** Roles a person may choose for themselves when signing up. */
const SELF_REGISTRATION_ROLES = Object.freeze([ROLES.CUSTOMER, ROLES.OWNER]);

const BOOKING_STATUS = Object.freeze({
  PENDING: "pending",
  CONFIRMED: "confirmed",
  CANCELLED: "cancelled",
  COMPLETED: "completed",
});

/** Statuses that hold a date for a venue (used for double-booking checks). */
const ACTIVE_BOOKING_STATUSES = Object.freeze([
  BOOKING_STATUS.PENDING,
  BOOKING_STATUS.CONFIRMED,
]);

const VENUE_STATUS = Object.freeze({
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
});

const CONTACT_STATUS = Object.freeze({
  NEW: "new",
  REVIEWED: "reviewed",
  RESPONDED: "responded",
});

const OTP_TYPES = Object.freeze({
  VERIFY: "verify",
  RESET: "reset",
});

/** OTP lifetime in seconds (also used for the OTP collection TTL index). */
const OTP_TTL_SECONDS = 600;
const OTP_MAX_ATTEMPTS = 5;

module.exports = {
  ROLES,
  SELF_REGISTRATION_ROLES,
  BOOKING_STATUS,
  ACTIVE_BOOKING_STATUSES,
  VENUE_STATUS,
  CONTACT_STATUS,
  OTP_TYPES,
  OTP_TTL_SECONDS,
  OTP_MAX_ATTEMPTS,
};
