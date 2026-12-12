const crypto = require("crypto");
const OTP = require("../models/OTP");
const ApiError = require("./ApiError");
const { OTP_MAX_ATTEMPTS } = require("../config/constants");

/** Cryptographically secure 6-digit code. */
const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

/** Replaces any existing OTP for the email with a new one and returns it. */
const issueOtp = async (email, otpType) => {
  const otp = generateOtp();
  await OTP.deleteMany({ email });
  await OTP.create({ email, otp, otpType });
  return otp;
};

/**
 * Checks a submitted code. Wrong guesses are counted and the code is revoked
 * after OTP_MAX_ATTEMPTS, which blocks brute-forcing a 6-digit code.
 * Throws 400 "Invalid or expired OTP" on any failure; deletes the code on success.
 */
const consumeOtp = async (email, otp, otpType) => {
  const record = await OTP.findOne({ email, otpType });
  const submitted = String(otp ?? "");

  const matches =
    record &&
    record.otp.length === submitted.length &&
    crypto.timingSafeEqual(Buffer.from(record.otp), Buffer.from(submitted));

  if (!matches) {
    if (record) {
      record.attempts += 1;
      if (record.attempts >= OTP_MAX_ATTEMPTS) await record.deleteOne();
      else await record.save();
    }
    throw ApiError.badRequest("Invalid or expired OTP");
  }

  await OTP.deleteMany({ email });
};

module.exports = { generateOtp, issueOtp, consumeOtp };
