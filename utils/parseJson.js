/**
 * Multipart form fields arrive as strings. This accepts either an already
 * parsed value or a JSON string and returns the parsed value.
 * Returns `fallback` when the string is not valid JSON.
 */
const parseJson = (value, fallback = undefined) => {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

module.exports = parseJson;
