const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { issueOtp, consumeOtp } = require("../utils/otp");
const { toAuthUser, normalizeEmail } = require("../utils/serializers");
const {
  generateToken,
  generateResetToken,
  verifyToken,
} = require("../utils/jwt");
const {
  sendOTPEmail,
  sendVerificationOTPEmail,
} = require("../services/emailService");
const {
  ROLES,
  SELF_REGISTRATION_ROLES,
  OTP_TYPES,
} = require("../config/constants");

const MIN_PASSWORD_LENGTH = 8;

// =============== REGISTER =================
exports.register = asyncHandler(async (req, res) => {
  const { name, password, phone } = req.body;
  const email = normalizeEmail(req.body.email);
  const role = req.body.role || ROLES.CUSTOMER;

  // Only customer and owner accounts can be self-registered.
  if (!SELF_REGISTRATION_ROLES.includes(role)) {
    throw ApiError.badRequest("Invalid account type");
  }

  const existingUser = await User.findOne({ email });
  if (existingUser?.isVerified) {
    throw ApiError.badRequest("User already exists");
  }

  const user =
    existingUser ||
    (await User.create({
      name,
      email,
      password,
      phone,
      role,
      isVerified: false,
    }));

  const otp = await issueOtp(email, OTP_TYPES.VERIFY);

  try {
    await sendVerificationOTPEmail(email, otp, user.name);
  } catch (emailError) {
    console.error("Registration OTP email failed:", emailError.message);
    return res.status(503).json({
      success: false,
      message:
        "Your account is saved, but we couldn't send the verification email. Please try registering again to resend the code.",
      email: user.email,
      emailError: true,
    });
  }

  res.status(201).json({
    success: true,
    message: existingUser
      ? "Verification code resent. Please check your email."
      : "Registration successful. Please verify your email with the OTP sent.",
    email: user.email,
  });
});

// =============== VERIFY EMAIL (during registration) =================
exports.verifyEmail = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);

  await consumeOtp(email, req.body.otp, OTP_TYPES.VERIFY);
  await User.findOneAndUpdate({ email }, { isVerified: true });

  res.status(200).json({
    success: true,
    message: "Email verified successfully. You can now log in.",
  });
});

// =============== LOGIN =================
exports.login = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const email = normalizeEmail(req.body.email);

  if (!email || !password) {
    throw ApiError.badRequest("Please provide email and password");
  }

  const user = await User.findOne({ email }).select("+password");

  // Check the password first so account status is never revealed to someone
  // who does not know the password.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized("Invalid credentials");
  }

  if (user.isActive === false) {
    throw ApiError.forbidden(
      "Account is deactivated. Please contact administrator."
    );
  }

  if (user.isVerified === false) {
    throw ApiError.unauthorized(
      "Email not verified. Please verify your email first.",
      { isVerified: false }
    );
  }

  res.json({
    success: true,
    token: generateToken(user._id),
    user: toAuthUser(user),
  });
});

// =============== CURRENT USER =================
exports.getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: toAuthUser(req.user) });
});

// =============== FORGOT PASSWORD (send OTP) =================
exports.forgotPassword = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);

  const user = await User.findOne({ email });
  if (!user) throw ApiError.notFound("User not found");

  // Unverified accounts get a verification code; verified ones a reset code.
  const otpType = user.isVerified ? OTP_TYPES.RESET : OTP_TYPES.VERIFY;
  const otp = await issueOtp(email, otpType);

  try {
    if (user.isVerified) await sendOTPEmail(email, otp, user.name);
    else await sendVerificationOTPEmail(email, otp, user.name);
  } catch (emailError) {
    console.error("Forgot Password OTP email failed:", emailError.message);
    throw new ApiError(
      500,
      "Failed to send OTP email. Please check your email configuration."
    );
  }

  res.status(200).json({
    success: true,
    message: user.isVerified
      ? "OTP sent successfully to your email for password reset."
      : "Verification OTP resent to your email.",
  });
});

// =============== VERIFY OTP (for password reset) =================
exports.verifyOTP = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);

  await consumeOtp(email, req.body.otp, OTP_TYPES.RESET);

  res.status(200).json({
    success: true,
    message: "OTP verified successfully.",
    resetToken: generateResetToken(email), // valid for 15 minutes
  });
});

// =============== RESET PASSWORD =================
exports.resetPassword = asyncHandler(async (req, res) => {
  const { newPassword, resetToken } = req.body;
  const email = normalizeEmail(req.body.email);

  if (!resetToken) {
    throw ApiError.unauthorized("Unauthorized. Please verify OTP first.");
  }

  const decoded = verifyToken(resetToken);
  if (!decoded || normalizeEmail(decoded.email) !== email) {
    throw ApiError.unauthorized("Invalid or expired reset token.");
  }

  if (!newPassword || newPassword.length < MIN_PASSWORD_LENGTH) {
    throw ApiError.badRequest(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`
    );
  }

  const user = await User.findOne({ email });
  if (!user) throw ApiError.notFound("User not found");

  user.password = newPassword;
  user.isVerified = true;
  await user.save();

  res.status(200).json({
    success: true,
    message:
      "Password reset successfully. You can now log in with your new password.",
  });
});
