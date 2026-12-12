const mongoose = require("mongoose");
const { normalizePhone, phoneValidator } = require("../utils/phone");
const { VENUE_STATUS } = require("../config/constants");

const venueSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Venue name is required"],
      trim: true,
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
    },
    address: {
      type: String,
      required: [true, "Address is required"],
      trim: true,
    },
    capacity: {
      type: Number,
      required: [true, "Capacity is required"],
      min: [1, "Capacity must be at least 1"],
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price must be positive"],
    },
    priceType: {
      type: String,
      default: "per day",
      trim: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviews: {
      type: Number,
      default: 0,
    },
    images: [
      {
        type: String,
      },
    ],
    videos: [
      {
        type: String,
      },
    ],
    amenities: [
      {
        type: String,
      },
    ],
    description: {
      type: String,
      required: [true, "Description is required"],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    ownerName: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      match: phoneValidator
    },
    status: {
      type: String,
      enum: Object.values(VENUE_STATUS),
      default: VENUE_STATUS.PENDING,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

venueSchema.index({ name: "text", location: "text", description: "text" });

venueSchema.pre("save", function (next) {
  if (this.isModified("phone")) {
    this.phone = normalizePhone(this.phone);
  }
  next();
});

module.exports = mongoose.model("Venue", venueSchema);
