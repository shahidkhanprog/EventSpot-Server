const parseJson = require("../utils/parseJson");
const { uploadBuffer, deleteByUrl } = require("./mediaService");

/** Uploads every file; rejects on the first failure. */
const uploadAll = async (files = [], folder, resourceType) => {
  const urls = [];
  for (const file of files) {
    urls.push(await uploadBuffer(file, folder, resourceType));
  }
  return urls;
};

/** Uploads every file, skipping (and logging) any that fail. */
const uploadAllLenient = async (files = [], folder, resourceType) => {
  const urls = [];
  for (const file of files) {
    try {
      urls.push(await uploadBuffer(file, folder, resourceType));
    } catch (error) {
      console.error(`Cloudinary upload error (${resourceType}):`, error.message);
    }
  }
  return urls;
};

/**
 * Removes the requested URLs from Cloudinary (failures are logged) and
 * returns the list without them. `requested` may be a JSON string or array.
 */
const removeAssets = async (current, requested, resourceType) => {
  const toDelete = parseJson(requested);
  if (!Array.isArray(toDelete)) return current;

  for (const url of toDelete) {
    await deleteByUrl(url, resourceType).catch((error) =>
      console.error(`Cloudinary ${resourceType} delete error:`, error.message)
    );
  }
  return current.filter((item) => !toDelete.includes(item));
};

/**
 * Applies the owner's custom image ordering. Entries starting with "new_"
 * are placeholders for newly uploaded files, in upload order. Anything not
 * mentioned in the order list is appended so nothing is lost.
 */
const orderImages = (existing, uploaded, orderInput) => {
  const order = parseJson(orderInput);
  if (!Array.isArray(order)) return [...existing, ...uploaded];

  const ordered = [];
  let nextUpload = 0;

  for (const item of order) {
    if (typeof item === "string" && item.startsWith("new_")) {
      if (nextUpload < uploaded.length) ordered.push(uploaded[nextUpload++]);
    } else if (existing.includes(item)) {
      ordered.push(item);
    }
  }

  while (nextUpload < uploaded.length) ordered.push(uploaded[nextUpload++]);
  existing.forEach((img) => {
    if (!ordered.includes(img)) ordered.push(img);
  });

  return ordered;
};

/** Deletes every image and video of a venue from Cloudinary (failures are logged, not thrown). */
const deleteVenueMedia = async (venue) => {
  const log = (error) => console.error("Cloudinary delete error:", error.message);
  for (const url of venue.images || []) await deleteByUrl(url, "image").catch(log);
  for (const url of venue.videos || []) await deleteByUrl(url, "video").catch(log);
};

module.exports = {
  uploadAll,
  uploadAllLenient,
  removeAssets,
  orderImages,
  deleteVenueMedia,
};
