const Review = require("../models/Review");
const Venue = require("../models/Venue");

/**
 * Recalculates a venue's average rating and review count from its reviews.
 * Call after a review is created, edited or deleted.
 */
const refreshVenueRating = async (venueId) => {
  const reviews = await Review.find({ venue: venueId }).select("rating");
  const count = reviews.length;
  const average = count
    ? reviews.reduce((sum, item) => sum + item.rating, 0) / count
    : 0;

  await Venue.findByIdAndUpdate(venueId, {
    rating: Number(average.toFixed(1)),
    reviews: count,
  });
};

module.exports = { refreshVenueRating };
