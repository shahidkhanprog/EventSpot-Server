const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const { cloudinary } = require("../config/cloudinary");
const { env } = require("../config/env");

const MB = 1024 * 1024;
const IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp"];
const VIDEO_FORMATS = ["mp4", "mov", "avi", "mkv"];

/** Rejects files whose MIME type does not start with the given prefix. */
const mimeFilter = (prefix, label) => (req, file, cb) => {
  if (file.mimetype.startsWith(`${prefix}/`)) cb(null, true);
  else cb(new Error(`Only ${label} files are allowed`), false);
};

/**
 * Builds a multer instance that uploads straight to Cloudinary.
 * @param {object} options
 * @param {string} options.folder  Sub-folder under the Cloudinary root folder
 * @param {number} options.maxSizeMb
 * @param {"image"|"video"} options.kind
 * @param {object[]} [options.transformation]
 */
const createCloudinaryUpload = ({ folder, maxSizeMb, kind, transformation }) => {
  const isVideo = kind === "video";
  const storage = new CloudinaryStorage({
    cloudinary,
    params: {
      folder: `${env.cloudinary.rootFolder}/${folder}`,
      allowed_formats: isVideo ? VIDEO_FORMATS : IMAGE_FORMATS,
      ...(isVideo ? { resource_type: "video" } : {}),
      ...(transformation ? { transformation } : {}),
    },
  });

  return multer({
    storage,
    limits: { fileSize: maxSizeMb * MB },
    fileFilter: mimeFilter(kind, kind),
  });
};

const uploadImages = createCloudinaryUpload({
  folder: "images",
  kind: "image",
  maxSizeMb: 5,
  transformation: [{ width: 1200, height: 800, crop: "limit", quality: "auto" }],
});

const uploadProfilePicture = createCloudinaryUpload({
  folder: "profiles",
  kind: "image",
  maxSizeMb: 2, // plenty for a 400x400 avatar
  transformation: [
    { width: 400, height: 400, crop: "fill", gravity: "face", quality: "auto" },
  ],
});

const uploadVideos = createCloudinaryUpload({
  folder: "videos",
  kind: "video",
  maxSizeMb: 50,
});

/**
 * Venue media is buffered in memory and uploaded by the media service so the
 * controller can handle partial failures per file.
 */
const uploadVenueMedia = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * MB },
}).fields([
  { name: "images", maxCount: 10 },
  { name: "videos", maxCount: 2 },
]);

module.exports = {
  createCloudinaryUpload,
  uploadImages,
  uploadProfilePicture,
  uploadVideos,
  uploadVenueMedia,
};
