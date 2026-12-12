/**
 * Returns a new object containing only the listed keys that are present in
 * `source`. Used to whitelist request fields and prevent mass assignment.
 */
const pick = (source = {}, keys = []) =>
  keys.reduce((result, key) => {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      result[key] = source[key];
    }
    return result;
  }, {});

module.exports = pick;
