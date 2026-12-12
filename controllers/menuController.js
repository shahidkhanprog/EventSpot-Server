const Menu = require("../models/Menu");
const Venue = require("../models/Venue");
const asyncHandler = require("../utils/asyncHandler");
const pick = require("../utils/pick");
const { assertOwnerOrAdmin, findByIdOr404 } = require("../utils/access");

const MENU_FIELDS = ["name", "pricePerHead", "items", "category"];

// GET MENUS BY VENUE (public)
exports.getMenusByVenue = asyncHandler(async (req, res) => {
  const menus = await Menu.find({ venue: req.params.venueId });
  res.json({ success: true, count: menus.length, data: menus });
});

// CREATE MENU (owner/admin)
exports.createMenu = asyncHandler(async (req, res) => {
  const venue = await findByIdOr404(
    Venue.findById(req.body.venue),
    "Venue not found"
  );
  assertOwnerOrAdmin(req.user, venue.owner, "Not authorized to add menu to this venue");

  const menu = await Menu.create({
    ...pick(req.body, MENU_FIELDS),
    venue: venue._id,
  });

  res.status(201).json({ success: true, data: menu });
});

// UPDATE MENU
exports.updateMenu = asyncHandler(async (req, res) => {
  const menu = await findByIdOr404(Menu.findById(req.params.id), "Menu not found");

  const venue = await Venue.findById(menu.venue);
  if (venue) {
    assertOwnerOrAdmin(req.user, venue.owner, "Not authorized to update this menu");
  }

  const updated = await Menu.findByIdAndUpdate(
    req.params.id,
    pick(req.body, MENU_FIELDS),
    { new: true, runValidators: true }
  );

  res.json({ success: true, data: updated });
});

// DELETE MENU
exports.deleteMenu = asyncHandler(async (req, res) => {
  const menu = await findByIdOr404(Menu.findById(req.params.id), "Menu not found");

  const venue = await Venue.findById(menu.venue);
  if (venue) {
    assertOwnerOrAdmin(req.user, venue.owner, "Not authorized to delete this menu");
  }

  await menu.deleteOne();
  res.json({ success: true, message: "Menu removed" });
});
