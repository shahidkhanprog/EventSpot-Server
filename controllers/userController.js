const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { isOwnerOrAdmin, findByIdOr404 } = require("../utils/access");
const { deleteAsset } = require("../services/mediaService");
const { ROLES } = require("../config/constants");

exports.getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select("-password").sort("-createdAt");
  res.json({ success: true, count: users.length, data: users });
});

exports.getUserById = asyncHandler(async (req, res) => {
  // A user may read their own profile; admins may read anyone's.
  if (!isOwnerOrAdmin(req.user, req.params.id)) {
    throw ApiError.forbidden("Not authorized to view this user");
  }

  const user = await findByIdOr404(
    User.findById(req.params.id).select("-password").populate("venues"),
    "User not found"
  );

  res.json({ success: true, data: user });
});

// Updates the signed-in user's own profile and, optionally, password.
exports.updateUser = asyncHandler(async (req, res) => {
  const { name, phone, currentPassword, newPassword } = req.body;

  const user = await findByIdOr404(
    User.findById(req.user.id).select("+password"),
    "User not found"
  );

  if (name) user.name = name;
  if (phone) user.phone = phone;

  if (newPassword) {
    if (!currentPassword) {
      throw ApiError.badRequest("Current password is required to set a new one");
    }
    if (!(await user.comparePassword(currentPassword))) {
      throw ApiError.unauthorized("Current password is incorrect");
    }
    user.password = newPassword;
  }

  await user.save();

  const updatedUser = await User.findById(user._id).select("-password");
  res.json({ success: true, data: updatedUser });
});

exports.updateProfilePicture = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest("Please upload an image");

  const user = await User.findById(req.user.id);

  if (user.profilePicture?.public_id) {
    await deleteAsset(user.profilePicture.public_id);
  }

  user.profilePicture = { public_id: req.file.filename, url: req.file.path };
  await user.save();

  res.json({ success: true, data: { profilePicture: user.profilePicture } });
});

exports.deleteProfilePicture = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);

  if (user.profilePicture?.public_id) {
    await deleteAsset(user.profilePicture.public_id);
  }

  user.profilePicture = { public_id: null, url: null };
  await user.save();

  res.json({ success: true, message: "Profile picture deleted successfully" });
});

exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await findByIdOr404(User.findById(req.params.id), "User not found");
  await user.deleteOne();
  res.json({ success: true, message: "User deleted successfully" });
});

exports.updateUserRole = asyncHandler(async (req, res) => {
  const user = await findByIdOr404(
    User.findByIdAndUpdate(
      req.params.id,
      { role: req.body.role },
      { new: true, runValidators: true }
    ).select("-password"),
    "User not found"
  );

  res.json({ success: true, data: user });
});

exports.getStats = asyncHandler(async (req, res) => {
  const [totalUsers, customers, owners, admins] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: ROLES.CUSTOMER }),
    User.countDocuments({ role: ROLES.OWNER }),
    User.countDocuments({ role: ROLES.ADMIN }),
  ]);

  res.json({ success: true, data: { totalUsers, customers, owners, admins } });
});

exports.updateUserStatus = asyncHandler(async (req, res) => {
  const user = await findByIdOr404(
    User.findByIdAndUpdate(
      req.params.id,
      { isActive: req.body.isActive },
      { new: true, runValidators: true }
    ).select("-password"),
    "User not found"
  );

  res.json({ success: true, data: user });
});
