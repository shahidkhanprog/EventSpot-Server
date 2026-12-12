/** Public shape of a user returned by the auth endpoints. */
const toAuthUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  profilePicture: user.profilePicture,
});

/** Normalises an email address for lookups. */
const normalizeEmail = (email) => String(email ?? "").trim().toLowerCase();

module.exports = { toAuthUser, normalizeEmail };
