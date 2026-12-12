const Booking = require("../models/Booking");
const Venue = require("../models/Venue");
const Menu = require("../models/Menu");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const bestEffort = require("../utils/bestEffort");
const { assertOwnerOrAdmin, isOwnerOrAdmin, findByIdOr404 } = require("../utils/access");
const { ACTIVE_BOOKING_STATUSES, BOOKING_STATUS } = require("../config/constants");
const {
  sendBookingConfirmationEmailToCustomer,
  sendBookingNotificationToOwner,
  sendBookingStatusUpdateEmail,
  sendBookingCancellationEmail,
} = require("../services/emailService");

/** Sends a standard list response: { success, count, data }. */
const sendList = (res, items) =>
  res.json({ success: true, count: items.length, data: items });

exports.createBooking = asyncHandler(async (req, res) => {
  const { venue, eventDate, eventType, guestCount, message, phone, name, email, menuId } =
    req.body;

  await findByIdOr404(Venue.findById(venue), "Venue not found");

  const menu = await findByIdOr404(Menu.findById(menuId), "Menu not found");

  // The chosen menu must belong to the venue being booked.
  if (menu.venue.toString() !== String(venue)) {
    throw ApiError.badRequest("Invalid menu for this venue");
  }

  const existingBooking = await Booking.findOne({
    venue,
    eventDate,
    status: { $in: ACTIVE_BOOKING_STATUSES },
  });
  if (existingBooking) throw ApiError.badRequest("This date is already booked");

  const pricePerHead = menu.pricePerHead;
  const totalAmount = pricePerHead * guestCount;

  const booking = await Booking.create({
    venue,
    customer: req.user.id,
    customerName: name,
    eventDate,
    eventType,
    guestCount,
    message,
    phone: phone || req.user.phone,
    email: email || req.user.email,
    menu: menu._id,
    // Snapshot so later menu edits do not change existing bookings
    menuDetails: { name: menu.name, pricePerHead: menu.pricePerHead },
    pricePerHead,
    totalAmount,
    status: BOOKING_STATUS.PENDING,
  });

  const populatedBooking = await Booking.findById(booking._id)
    .populate({
      path: "venue",
      select: "name location owner",
      populate: { path: "owner", select: "name email" },
    })
    .populate("customer", "name email phone")
    .populate("menu", "name pricePerHead");

  // Notification failures must not fail the booking itself.
  await bestEffort("Booking email notification", async () => {
    await sendBookingConfirmationEmailToCustomer(
      populatedBooking,
      populatedBooking.venue,
      populatedBooking.customer
    );
    await sendBookingNotificationToOwner(
      populatedBooking,
      populatedBooking.venue,
      populatedBooking.venue.owner
    );
  });

  res.status(201).json({ success: true, data: populatedBooking });
});

exports.getUserBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ customer: req.user.id })
    .populate("venue", "name location images price")
    .populate("menu", "name pricePerHead")
    .sort("-createdAt");

  sendList(res, bookings);
});

exports.getVenueBookings = asyncHandler(async (req, res) => {
  const venue = await findByIdOr404(Venue.findById(req.params.venueId), "Venue not found");
  assertOwnerOrAdmin(req.user, venue.owner);

  const bookings = await Booking.find({ venue: req.params.venueId })
    .populate("customer", "name email phone")
    .populate("menu", "name pricePerHead")
    .sort("-createdAt");

  sendList(res, bookings);
});

exports.getOwnerBookings = asyncHandler(async (req, res) => {
  const venues = await Venue.find({ owner: req.user.id }).select("_id");

  const bookings = await Booking.find({ venue: { $in: venues.map((v) => v._id) } })
    .populate("venue", "name location price images")
    .populate("customer", "name email phone")
    .populate("menu", "name pricePerHead")
    .sort("-createdAt");

  sendList(res, bookings);
});

exports.getAllBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find()
    .populate("venue", "name location")
    .populate("customer", "name email phone")
    .sort("-createdAt");

  sendList(res, bookings);
});

exports.updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, cancellationReason } = req.body;

  const booking = await findByIdOr404(
    Booking.findById(req.params.id)
      .populate("customer", "name email phone")
      .populate("venue", "name owner"),
    "Booking not found"
  );

  const venue = booking.venue;
  if (!venue) throw ApiError.notFound("Venue not found");
  assertOwnerOrAdmin(req.user, venue.owner);

  const previousStatus = booking.status;
  booking.status = status;
  if (status === BOOKING_STATUS.CANCELLED && cancellationReason) {
    booking.cancellationReason = cancellationReason;
  }
  await booking.save();

  await bestEffort("Booking status update email", async () => {
    if (status === BOOKING_STATUS.CANCELLED) {
      await sendBookingCancellationEmail(booking, venue, booking.customer, cancellationReason);
    } else if (status !== previousStatus) {
      await sendBookingStatusUpdateEmail(booking, venue, booking.customer);
    }
  });

  res.json({ success: true, data: booking });
});

exports.getReservedDates = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({
    venue: req.params.venueId,
    status: { $in: ACTIVE_BOOKING_STATUSES },
    eventDate: { $gte: new Date() },
  }).select("eventDate");

  res.json({ success: true, data: bookings.map((booking) => booking.eventDate) });
});

exports.deleteBooking = asyncHandler(async (req, res) => {
  const booking = await findByIdOr404(Booking.findById(req.params.id), "Booking not found");
  const venue = await Venue.findById(booking.venue);

  // Allowed: the customer who booked, the venue owner, or an admin.
  const allowed =
    String(booking.customer) === req.user.id ||
    isOwnerOrAdmin(req.user, venue?.owner);
  if (!allowed) throw ApiError.forbidden("Not authorized to delete this booking");

  await booking.deleteOne();
  res.json({ success: true, message: "Booking deleted successfully" });
});
