const mongoose = require("mongoose");
const { OTP_TYPES, OTP_TTL_SECONDS } = require("../config/constants");

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
  },
  otp: {
    type: String,
    required: true,
  },
  otpType: {
    type: String,
    enum: Object.values(OTP_TYPES),
    default: OTP_TYPES.RESET,
  },
  // Number of wrong guesses; the code is revoked once the limit is reached.
  attempts: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: OTP_TTL_SECONDS,
  },
});

otpSchema.index({ email: 1 });

module.exports = mongoose.model("OTP", otpSchema);
