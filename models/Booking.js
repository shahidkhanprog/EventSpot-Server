const mongoose = require("mongoose");
const { normalizePhone, phoneValidator } = require("../utils/phone");
const {
  BOOKING_STATUS,
  ACTIVE_BOOKING_STATUSES,
} = require("../config/constants");

const bookingSchema = new mongoose.Schema(
  {
    venue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Venue",
      required: true,
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    customerName: {
      type: String,
      required: true,
    },

    eventDate: {
      type: Date,
      required: [true, "Event date is required"],
    },

    eventType: {
      type: String,
      required: [true, "Event type is required"],
    },

    guestCount: {
      type: Number,
      required: [true, "Guest count is required"],
      min: 1,
    },

    // 🔥 MENU REFERENCE
    menu: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Menu",
      required: true,
    },

    // 🔥 SNAPSHOT (VERY IMPORTANT)
    menuDetails: {
      name: String,
      pricePerHead: Number,
    },

    // 🔥 PRICING
    pricePerHead: {
      type: Number,
      required: true,
    },

    totalAmount: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: Object.values(BOOKING_STATUS),
      default: BOOKING_STATUS.PENDING,
    },

    phone: {
      type: String,
      required: true,
      match: phoneValidator
    },

    email: {
      type: String,
      required: true,
    },

    message: {
      type: String,
    },

    cancellationReason: {
      type: String,
    },
  },
  {
    timestamps: true,
  },
);

// Indexes to prevent double booking and optimize queries
bookingSchema.index(
  { venue: 1, eventDate: 1 }, 
  { 
    unique: true, 
    partialFilterExpression: { status: { $in: ACTIVE_BOOKING_STATUSES } } 
  }
);
bookingSchema.index({ customer: 1 });

bookingSchema.pre("save", function (next) {
  if (this.isModified("phone")) {
    this.phone = normalizePhone(this.phone);
  }
  next();
});

module.exports = mongoose.model("Booking", bookingSchema);
