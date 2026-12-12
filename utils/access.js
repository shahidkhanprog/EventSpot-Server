const ApiError = require("./ApiError");
const { ROLES } = require("../config/constants");

const isAdmin = (user) => user?.role === ROLES.ADMIN;

/** True when the user owns the resource (by id) or is an administrator. */
const isOwnerOrAdmin = (user, ownerId) =>
  isAdmin(user) || String(ownerId) === String(user?.id);

/** Throws 403 unless the user owns the resource or is an administrator. */
const assertOwnerOrAdmin = (user, ownerId, message = "Not authorized") => {
  if (!isOwnerOrAdmin(user, ownerId)) throw ApiError.forbidden(message);
};

/** Loads a document by id or throws 404 with the given message. */
const findByIdOr404 = async (query, notFoundMessage) => {
  const doc = await query;
  if (!doc) throw ApiError.notFound(notFoundMessage);
  return doc;
};

module.exports = { isAdmin, isOwnerOrAdmin, assertOwnerOrAdmin, findByIdOr404 };
