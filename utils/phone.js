/**
 * Pakistani mobile number helpers.
 * Accepted input: +92 3XX XXXXXXX, 92 3XX XXXXXXX or 03XX XXXXXXX
 * (spaces and dashes allowed). Stored format: 923XXXXXXXXX.
 */
const phoneRegex = /^(?:\+92|92|0)?3\d{2}[- ]?\d{7}$/;

const PHONE_MESSAGE = "Please enter a valid Pakistani phone number";

/** Mongoose `match` validator tuple, shared by every model with a phone field. */
const phoneValidator = [phoneRegex, PHONE_MESSAGE];

/**
 * Normalises a phone number to 923XXXXXXXXX.
 * @param {string} phone
 * @returns {string}
 */
const normalizePhone = (phone) => {
  if (!phone) return phone;

  // Remove spaces, dashes and the "+" sign
  let normalized = phone.replace(/[\s\-+]/g, "");

  // 03XX... -> 923XX...
  if (normalized.startsWith("0")) {
    normalized = "92" + normalized.substring(1);
  }

  return normalized;
};

module.exports = { normalizePhone, phoneRegex, phoneValidator, PHONE_MESSAGE };
