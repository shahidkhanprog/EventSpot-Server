const Venue = require("../models/Venue");
const User = require("../models/User");
const Menu = require("../models/Menu");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const pick = require("../utils/pick");
const parseJson = require("../utils/parseJson");
const { isAdmin, assertOwnerOrAdmin, findByIdOr404 } = require("../utils/access");
const {
  uploadAll,
  uploadAllLenient,
  removeAssets,
  orderImages,
  deleteVenueMedia,
} = require("../services/venueMediaService");
const { VENUE_STATUS } = require("../config/constants");

/** Fields an owner may set. Status, rating, owner etc. are never taken from the body. */
const VENUE_FIELDS = ["name", "location", "address", "priceType", "description", "phone"];
const MENU_FIELDS = ["name", "pricePerHead", "items", "category"];

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toInt = (value) => {
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
};

/** Builds a { $gte, $lte } range filter, or undefined when neither bound is valid. */
const buildRange = (min, max) => {
  const range = {};
  if (toInt(min) !== undefined) range.$gte = toInt(min);
  if (toInt(max) !== undefined) range.$lte = toInt(max);
  return Object.keys(range).length ? range : undefined;
};

/** Public listing filter. Only approved venues are visible unless an admin asks otherwise. */
const buildVenueQuery = (params, user) => {
  const { location, minCapacity, maxCapacity, minPrice, maxPrice, amenities, search, status } =
    params;
  const query = {};

  if (isAdmin(user) && status) {
    if (status !== "all") query.status = status;
  } else {
    query.status = VENUE_STATUS.APPROVED;
  }

  if (location && location !== "all") {
    query.location = { $regex: escapeRegex(location), $options: "i" };
  }

  const capacity = buildRange(minCapacity, maxCapacity);
  if (capacity) query.capacity = capacity;

  const price = buildRange(minPrice, maxPrice);
  if (price) query.price = price;

  if (amenities) query.amenities = { $all: amenities.split(",") };
  if (search) query.$text = { $search: search };

  return query;
};

exports.getAllVenues = asyncHandler(async (req, res) => {
  const venues = await Venue.find(buildVenueQuery(req.query, req.user))
    .populate("owner", "name email phone")
    .sort("-createdAt");

  res.json({ success: true, count: venues.length, data: venues });
});

exports.getVenueById = asyncHandler(async (req, res) => {
  const venue = await findByIdOr404(
    Venue.findById(req.params.id).populate("owner", "name email phone"),
    "Venue not found"
  );

  res.json({ success: true, data: venue });
});

exports.createVenue = asyncHandler(async (req, res) => {
  const amenities = parseJson(req.body.amenities, null);
  if (amenities === null) throw ApiError.badRequest("Invalid amenities format");

  const images = await uploadAll(req.files?.images, "images", "image");
  const videos = await uploadAll(req.files?.videos, "videos", "video");

  const venue = await Venue.create({
    ...pick(req.body, [...VENUE_FIELDS, "capacity", "price"]),
    amenities,
    owner: req.user.id,
    ownerName: req.user.name,
    phone: req.body.phone || req.user.phone,
    images,
    videos,
  });

  // Optional menu packages sent along with the venue (JSON string)
  const menus = parseJson(req.body.menus);
  if (Array.isArray(menus)) {
    const menusToCreate = menus
      .filter((menu) => menu.name && menu.pricePerHead)
      .map((menu) => ({ ...pick(menu, MENU_FIELDS), venue: venue._id }));

    if (menusToCreate.length > 0) {
      try {
        await Menu.insertMany(menusToCreate);
      } catch (menuError) {
        console.error("Error creating menus:", menuError.message);
      }
    }
  }

  await User.findByIdAndUpdate(req.user.id, { $push: { venues: venue._id } });

  res.status(201).json({ success: true, data: venue });
});

exports.updateVenue = asyncHandler(async (req, res) => {
  const venue = await findByIdOr404(Venue.findById(req.params.id), "Venue not found");
  assertOwnerOrAdmin(req.user, venue.owner, "Not authorized to update this venue");

  const { capacity, price, amenities, deletedImages, deletedVideos, imagesOrder } = req.body;

  const updateData = pick(req.body, VENUE_FIELDS);
  // Multipart fields arrive as strings
  if (capacity) updateData.capacity = Number(capacity);
  if (price) updateData.price = Number(price);

  if (amenities) {
    const parsed = parseJson(amenities);
    if (parsed !== undefined) updateData.amenities = parsed;
    else console.error("Error parsing amenities");
  }

  // Images: remove deleted ones, upload new ones, then apply the chosen order
  const keptImages = await removeAssets(
    Array.isArray(venue.images) ? [...venue.images] : [],
    deletedImages,
    "image"
  );
  const uploadedImages = await uploadAllLenient(req.files?.images, "images", "image");
  updateData.images = orderImages(keptImages, uploadedImages, imagesOrder);

  // Videos: remove deleted ones, then append new uploads
  const keptVideos = await removeAssets(
    Array.isArray(venue.videos) ? [...venue.videos] : [],
    deletedVideos,
    "video"
  );
  const uploadedVideos = await uploadAllLenient(req.files?.videos, "videos", "video");
  updateData.videos = [...keptVideos, ...uploadedVideos];

  const updatedVenue = await Venue.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });

  res.json({ success: true, data: updatedVenue });
});

exports.deleteVenue = asyncHandler(async (req, res) => {
  const venue = await findByIdOr404(Venue.findById(req.params.id), "Venue not found");
  assertOwnerOrAdmin(req.user, venue.owner, "Not authorized to delete this venue");

  await deleteVenueMedia(venue);
  await venue.deleteOne();
  await User.findByIdAndUpdate(venue.owner, { $pull: { venues: venue._id } });

  res.json({ success: true, message: "Venue deleted successfully" });
});

exports.getOwnerVenues = asyncHandler(async (req, res) => {
  const venues = await Venue.find({ owner: req.user.id }).sort("-createdAt");
  res.json({ success: true, count: venues.length, data: venues });
});

/** Shared by approve/reject: sets the review status of a venue. */
const setVenueStatus = (status) =>
  asyncHandler(async (req, res) => {
    const venue = await findByIdOr404(
      Venue.findByIdAndUpdate(req.params.id, { status }, { new: true }),
      "Venue not found"
    );
    res.json({ success: true, data: venue });
  });

exports.approveVenue = setVenueStatus(VENUE_STATUS.APPROVED);
exports.rejectVenue = setVenueStatus(VENUE_STATUS.REJECTED);
