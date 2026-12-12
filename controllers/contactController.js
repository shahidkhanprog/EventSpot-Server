const Contact = require("../models/Contact");
const asyncHandler = require("../utils/asyncHandler");
const bestEffort = require("../utils/bestEffort");
const pick = require("../utils/pick");
const { findByIdOr404 } = require("../utils/access");
const { sendContactNotificationEmail } = require("../services/emailService");

exports.createContact = asyncHandler(async (req, res) => {
  const contact = await Contact.create(
    pick(req.body, ["name", "email", "subject", "message"])
  );

  await bestEffort("Contact notification email", () =>
    sendContactNotificationEmail(contact)
  );

  res.status(201).json({ success: true, data: contact });
});

exports.getAllContacts = asyncHandler(async (req, res) => {
  const contacts = await Contact.find().sort("-createdAt");
  res.json({ success: true, count: contacts.length, data: contacts });
});

exports.updateContactStatus = asyncHandler(async (req, res) => {
  const { status, response } = req.body;

  const contact = await findByIdOr404(
    Contact.findByIdAndUpdate(
      req.params.id,
      { status, response },
      { new: true, runValidators: true }
    ),
    "Contact message not found"
  );

  res.json({ success: true, data: contact });
});

exports.deleteContact = asyncHandler(async (req, res) => {
  await findByIdOr404(
    Contact.findByIdAndDelete(req.params.id),
    "Contact not found"
  );
  res.status(200).json({ message: "Contact deleted successfully" });
});
