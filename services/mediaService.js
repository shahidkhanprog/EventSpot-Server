const { cloudinary } = require("../config/cloudinary");
const { env } = require("../config/env");

const IMAGE_TRANSFORMATION = [
  { width: 1200, height: 800, crop: "limit", quality: "auto" },
];

/**
 * Uploads an in-memory file (multer memoryStorage) to Cloudinary.
 * @param {{buffer: Buffer}} file
 * @param {string} folder         Sub-folder under the root folder
 * @param {"image"|"video"} resourceType
 * @returns {Promise<string>} secure URL of the uploaded asset
 */
const uploadBuffer = (file, folder, resourceType = "image") =>
  new Promise((resolve, reject) => {
    const options = {
      folder: `${env.cloudinary.rootFolder}/${folder}`,
      resource_type: resourceType,
      ...(resourceType === "image" ? { transformation: IMAGE_TRANSFORMATION } : {}),
    };

    cloudinary.uploader
      .upload_stream(options, (error, result) =>
        error ? reject(error) : resolve(result.secure_url)
      )
      .end(file.buffer);
  });

/**
 * Extracts the Cloudinary public id from a delivery URL.
 * e.g. https://res.cloudinary.com/x/image/upload/v123/eventspot/images/a.jpg
 *   -> eventspot/images/a
 */
const extractPublicId = (url) => {
  if (!url) return null;

  const parts = url.split("/");
  const uploadIndex = parts.indexOf("upload");
  if (uploadIndex === -1 || uploadIndex === parts.length - 1) return null;

  // Skip the version segment (v12345678) when present
  let startIndex = uploadIndex + 1;
  if (parts[startIndex].startsWith("v") && !isNaN(parts[startIndex].substring(1))) {
    startIndex++;
  }

  return parts.slice(startIndex).join("/").split(".")[0];
};

/** Deletes an asset by public id. Rejects if Cloudinary reports an error. */
const deleteAsset = (publicId, resourceType = "image") =>
  cloudinary.uploader.destroy(publicId, { resource_type: resourceType });

/** Deletes an asset given its URL. Resolves to null when the URL has no public id. */
const deleteByUrl = async (url, resourceType = "image") => {
  const publicId = extractPublicId(url);
  return publicId ? deleteAsset(publicId, resourceType) : null;
};

module.exports = { uploadBuffer, extractPublicId, deleteAsset, deleteByUrl };
