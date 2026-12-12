const express = require("express");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({ success: true, status: "ok", uptime: process.uptime() });
});

router.use("/auth", require("./authRoutes"));
router.use("/venues", require("./venueRoutes"));
router.use("/reviews", require("./reviewRoutes"));
router.use("/bookings", require("./bookingRoutes"));
router.use("/contacts", require("./contactRoutes"));
router.use("/users", require("./userRoutes"));
router.use("/menus", require("./menuRoutes"));

module.exports = router;
