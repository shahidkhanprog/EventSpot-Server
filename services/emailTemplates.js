/**
 * HTML email building blocks. Styles are inline because many email clients
 * ignore <style> blocks. All dynamic values are HTML-escaped.
 */
const { env } = require("../config/env");

const BRAND = env.brand.name;
const NAVY = "#0F1C2E";
const GOLD = "#d4af37";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatDate = (date, long = false) =>
  new Date(date).toLocaleDateString(
    "en-US",
    long
      ? { weekday: "long", year: "numeric", month: "long", day: "numeric" }
      : undefined
  );

const clientLink = (path) => `${env.clientUrl.replace(/\/$/, "")}${path}`;

/** Page shell: header, content card, footer. */
const layout = (content, title) => `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:30px 10px;">
    <tr><td align="center">
      <table width="100%" style="max-width:600px;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e5e7eb;">
        <tr>
          <td style="background:${NAVY};padding:20px;text-align:center;">
            <h2 style="color:#ffffff;margin:0;font-size:20px;font-weight:600;">${BRAND}</h2>
            <p style="color:rgba(255,255,255,0.7);margin:4px 0 0;font-size:12px;">${escapeHtml(title)}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:25px;color:#111827;font-size:14px;line-height:1.6;">${content}</td>
        </tr>
        <tr>
          <td style="background:#f9fafb;text-align:center;padding:15px;font-size:12px;color:#6b7280;border-top:1px solid #e5e7eb;">
            <p style="margin:4px 0;"><strong>&copy; ${new Date().getFullYear()} ${BRAND}</strong></p>
            <p style="margin:4px 0;">This is an automated email. Please do not reply.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

/** Large one-time-code block. */
const otpBlock = (label, otp) => `
  <div style="text-align:center;margin:24px 0;">
    <p style="font-size:13px;color:#666;margin:0 0 10px;text-transform:uppercase;font-weight:bold;">${escapeHtml(label)}</p>
    <div style="display:inline-block;background:#f9fafb;border:1px dashed ${GOLD};border-radius:10px;padding:14px 28px;font-size:32px;font-weight:bold;letter-spacing:8px;color:${NAVY};">${escapeHtml(otp)}</div>
  </div>`;

/** Grey summary panel containing label/value rows. */
const detailsPanel = (rows, heading) => `
  <div style="background:#f9fafb;border-radius:12px;padding:25px;margin:25px 0;border:1px solid #e5e7eb;">
    ${heading ? `<h3 style="margin-top:0;color:${NAVY};border-bottom:1px solid #e5e7eb;padding-bottom:10px;">${escapeHtml(heading)}</h3>` : ""}
    <table width="100%" style="border-collapse:collapse;">
      ${rows
        .map(
          ([label, value, bold]) => `
        <tr>
          <td style="padding:10px 0;color:#666;">${escapeHtml(label)}:</td>
          <td style="text-align:right;${bold ? "font-weight:bold;" : ""}">${value}</td>
        </tr>`
        )
        .join("")}
    </table>
  </div>`;

const statusBadge = (status) => {
  const colors = { confirmed: "#10b981", pending: "#f59e0b", completed: "#6b7280", cancelled: "#ef4444" };
  return `<span style="background-color:${colors[status] || "#6b7280"};color:#ffffff;padding:4px 12px;border-radius:20px;font-size:12px;text-transform:uppercase;">${escapeHtml(status)}</span>`;
};

const button = (href, label) => `
  <div style="text-align:center;margin:24px 0;">
    <a href="${escapeHtml(href)}" style="display:inline-block;background:${GOLD};color:#ffffff;text-decoration:none;padding:12px 26px;border-radius:8px;font-weight:bold;">${escapeHtml(label)}</a>
  </div>`;

module.exports = {
  escapeHtml,
  formatDate,
  clientLink,
  layout,
  otpBlock,
  detailsPanel,
  statusBadge,
  button,
};
