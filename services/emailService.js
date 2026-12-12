const nodemailer = require("nodemailer");
const { env } = require("../config/env");
const { OTP_TTL_SECONDS } = require("../config/constants");
const {
  escapeHtml: esc,
  formatDate,
  clientLink,
  layout,
  otpBlock,
  detailsPanel,
  statusBadge,
  button,
} = require("./emailTemplates");

const BRAND = env.brand.name;
const OTP_MINUTES = OTP_TTL_SECONDS / 60;

const transporter = nodemailer.createTransport({
  host: env.email.host,
  port: env.email.port,
  secure: env.email.port === 465, // true for 465, false for other ports
  auth: { user: env.email.user, pass: env.email.pass },
  tls: { rejectUnauthorized: env.email.rejectUnauthorized },
});

/** Logs whether the SMTP connection works. Never throws. */
const verifyEmailTransport = () =>
  transporter.verify((error) => {
    if (error) console.error("SMTP Connection Error:", error.message);
    else console.log("SMTP Server is ready to take our messages");
  });

/** Sends an HTML email. Throws if delivery fails. */
const sendEmail = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: `"${env.email.fromName}" <${env.email.user}>`,
      to,
      subject,
      html,
    });
    console.log("Email sent: %s", info.messageId);
    return true;
  } catch (error) {
    console.error("Email send error:", error.message);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

// ---------------------------------------------------------------- accounts

const sendOTPEmail = (email, otp, name) =>
  sendEmail({
    to: email,
    subject: `${BRAND} - Password Reset Security Code`,
    html: layout(
      `
    <h2>Password Reset</h2>
    <p>Dear <strong>${esc(name)}</strong>,</p>
    <p>We received a request to reset the password for your ${BRAND} account. Use the one-time code below to continue:</p>
    ${otpBlock("Your Verification Code", otp)}
    <p><strong>Important:</strong> this code is valid for <strong>${OTP_MINUTES} minutes</strong>. Never share it with anyone. ${BRAND} staff will never ask for your password or code.</p>
    <p>If you did not request this, you can safely ignore this email.</p>
    <p>Best regards,<br><strong>The ${BRAND} Team</strong></p>`,
      "Security Verification"
    ),
  });

const sendVerificationOTPEmail = (email, otp, name) =>
  sendEmail({
    to: email,
    subject: `Verify Your ${BRAND} Account`,
    html: layout(
      `
    <h2>Welcome to ${BRAND}</h2>
    <p>Dear <strong>${esc(name)}</strong>,</p>
    <p>Thank you for signing up. To activate your account, please verify your email address with the code below:</p>
    ${otpBlock("Your Registration Code", otp)}
    <p>Enter this code on the verification page. It expires in <strong>${OTP_MINUTES} minutes</strong>.</p>
    <p>Once verified, you can browse venues and manage your bookings.</p>
    <p>Best regards,<br><strong>The ${BRAND} Team</strong></p>`,
      "Email Verification"
    ),
  });

// ---------------------------------------------------------------- bookings

const sendBookingConfirmationEmailToCustomer = (booking, venue, customer) =>
  sendEmail({
    to: customer.email,
    subject: `${BRAND} - Booking Request Received: ${venue.name}`,
    html: layout(
      `
    <h2>Booking Request Received</h2>
    <p>Dear <strong>${esc(customer.name)}</strong>,</p>
    <p>Your booking request for <strong>${esc(venue.name)}</strong> has been submitted. The venue owner will review it and you will be notified when its status changes.</p>
    ${detailsPanel(
      [
        ["Venue", esc(venue.name), true],
        ["Date", esc(formatDate(booking.eventDate, true)), true],
        ["Event Type", esc(booking.eventType)],
        ["Guests", `${esc(booking.guestCount)} Guests`],
        ["Estimated Total", `&#8360;${(booking.totalAmount || 0).toLocaleString()}`, true],
        ["Status", statusBadge(booking.status)],
      ],
      "Event Summary"
    )}
    ${button(clientLink("/my-bookings"), "View My Bookings")}
    <p>Thank you for using ${BRAND}.</p>`,
      "Booking Request Received"
    ),
  });

const sendBookingNotificationToOwner = (booking, venue, owner) =>
  sendEmail({
    to: owner.email,
    subject: `Action Required: New Booking Request for ${venue.name}`,
    html: layout(
      `
    <h2>New Booking Request</h2>
    <p>Dear <strong>${esc(owner.name)}</strong>,</p>
    <p>You have received a new booking request for <strong>${esc(venue.name)}</strong>:</p>
    ${detailsPanel(
      [
        ["Customer", esc(booking.customerName), true],
        ["Event Date", esc(formatDate(booking.eventDate)), true],
        ["Guest Count", esc(booking.guestCount)],
        ["Event Type", esc(booking.eventType)],
        ["Phone", esc(booking.phone)],
      ],
      "Booking Details"
    )}
    <p>Please review and respond to this request as soon as you can.</p>
    ${button(clientLink("/owner/booking"), "Manage Bookings")}
    <p>Best regards,<br><strong>The ${BRAND} Team</strong></p>`,
      "New Booking Request"
    ),
  });

const sendBookingStatusUpdateEmail = (booking, venue, customer) =>
  sendEmail({
    to: customer.email,
    subject: `${BRAND} - Booking Status Update: ${venue.name}`,
    html: layout(
      `
    <h2>Booking Status Updated</h2>
    <p>Dear <strong>${esc(customer.name)}</strong>,</p>
    <p>The status of your booking at <strong>${esc(venue.name)}</strong> is now: <strong>${esc(booking.status.toUpperCase())}</strong></p>
    ${detailsPanel([
      ["Venue", esc(venue.name), true],
      ["Date", esc(formatDate(booking.eventDate)), true],
      ["New Status", statusBadge(booking.status)],
    ])}
    ${button(clientLink("/my-bookings"), "View Booking Details")}
    <p>Thank you for using ${BRAND}.</p>`,
      "Booking Update"
    ),
  });

const sendBookingCancellationEmail = (booking, venue, customer, reason) =>
  sendEmail({
    to: customer.email,
    subject: `${BRAND} - Booking Cancelled: ${venue.name}`,
    html: layout(
      `
    <h2>Booking Cancelled</h2>
    <p>Dear <strong>${esc(customer.name)}</strong>,</p>
    <p>Your booking at <strong>${esc(venue.name)}</strong> for <strong>${esc(formatDate(booking.eventDate))}</strong> has been cancelled.</p>
    <div style="background-color:#fff1f2;border-radius:12px;padding:25px;margin:25px 0;border:1px solid #fecaca;">
      <h3 style="margin-top:0;color:#b91c1c;">Cancellation Reason</h3>
      <p style="color:#444;font-style:italic;">"${esc(reason || "No specific reason provided.")}"</p>
    </div>
    <p>If you have questions about this cancellation, please contact the venue owner or our support team.</p>
    ${button(clientLink("/venues"), "Browse Other Venues")}`,
      "Booking Cancelled"
    ),
  });

// ----------------------------------------------------------------- contact

const sendContactNotificationEmail = (contact) =>
  sendEmail({
    to: env.email.user,
    subject: `[Support Inquiry] ${contact.subject}`,
    html: layout(
      `
    <h2>New Contact Message</h2>
    <p>A new message was sent through the ${BRAND} contact form:</p>
    <div style="background-color:#f9fafb;border-radius:12px;padding:25px;margin:25px 0;border:1px solid #e5e7eb;">
      <p><strong>From:</strong> ${esc(contact.name)} (<a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>)</p>
      <p><strong>Subject:</strong> ${esc(contact.subject)}</p>
      <hr style="border:0;border-top:1px solid #eee;margin:15px 0;">
      <p><strong>Message:</strong></p>
      <p style="color:#444;white-space:pre-wrap;">${esc(contact.message)}</p>
    </div>
    <p>Please reply within the next business day.</p>`,
      "Contact Message"
    ),
  });

module.exports = {
  verifyEmailTransport,
  sendEmail,
  sendOTPEmail,
  sendVerificationOTPEmail,
  sendBookingConfirmationEmailToCustomer,
  sendBookingNotificationToOwner,
  sendBookingStatusUpdateEmail,
  sendBookingCancellationEmail,
  sendContactNotificationEmail,
};
