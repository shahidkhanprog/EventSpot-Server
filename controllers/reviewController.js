const Review = require("../models/Review");
const Venue = require("../models/Venue");
const Booking = require("../models/Booking");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const pick = require("../utils/pick");
const { isOwnerOrAdmin, findByIdOr404 } = require("../utils/access");
const { refreshVenueRating } = require("../utils/venueRating");
const { BOOKING_STATUS } = require("../config/constants");

exports.getVenueReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ venue: req.params.venueId })
    .populate("customer", "name profilePicture")
    .sort("-createdAt");

  res.json({ success: true, count: reviews.length, data: reviews });
});

exports.createReview = asyncHandler(async (req, res) => {
  const { rating, comment, bookingId } = req.body;
  const venueId = req.params.venueId;

  await findByIdOr404(Venue.findById(venueId), "Venue not found");

  // The reviewer must have a confirmed or completed booking at this venue.
  const booking = await Booking.findOne({
    _id: bookingId,
    customer: req.user.id,
    venue: venueId,
    status: { $in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.COMPLETED] },
  });

  if (!booking) {
    throw ApiError.badRequest(
      "You can only review venues with a confirmed or completed booking."
    );
  }

  // Completed bookings can be reviewed immediately; confirmed ones only
  // after the event date has passed.
  const isPast = new Date(booking.eventDate) < new Date();
  if (booking.status === BOOKING_STATUS.CONFIRMED && !isPast) {
    throw ApiError.badRequest(
      "For confirmed bookings, you can only review after the event date has passed. Alternatively, wait for the owner to mark it as completed."
    );
  }

  if (await Review.findOne({ booking: bookingId })) {
    throw ApiError.badRequest("This booking has already been reviewed.");
  }

  const review = await Review.create({
    venue: venueId,
    customer: req.user.id,
    customerName: req.user.name,
    booking: bookingId,
    rating,
    comment,
    eventType: booking.eventType,
  });

  await refreshVenueRating(venueId);

  res.status(201).json({ success: true, data: review });
});

exports.updateReview = asyncHandler(async (req, res) => {
  const review = await findByIdOr404(Review.findById(req.params.id), "Review not found");

  if (String(review.customer) !== req.user.id) {
    throw ApiError.forbidden("Not authorized to update this review");
  }

  const updated = await Review.findByIdAndUpdate(
    req.params.id,
    pick(req.body, ["rating", "comment"]),
    { new: true, runValidators: true }
  );

  await refreshVenueRating(updated.venue);

  res.json({ success: true, data: updated });
});

exports.deleteReview = asyncHandler(async (req, res) => {
  const review = await findByIdOr404(Review.findById(req.params.id), "Review not found");

  if (!isOwnerOrAdmin(req.user, review.customer)) {
    throw ApiError.forbidden("Not authorized to delete this review");
  }

  await review.deleteOne();
  await refreshVenueRating(review.venue);

  res.json({ success: true, message: "Review deleted successfully" });
});

exports.addOwnerReply = asyncHandler(async (req, res) => {
  const review = await findByIdOr404(
    Review.findById(req.params.id).populate("venue"),
    "Review not found"
  );

  if (String(review.venue.owner) !== req.user.id) {
    throw ApiError.forbidden("Only the venue owner can reply to this review");
  }

  review.ownerReply = { comment: req.body.comment, date: Date.now() };
  await review.save();

  res.json({ success: true, data: review });
});
