/**
 * Runs a side effect (such as sending an email) that must never fail the
 * request. Errors are logged and swallowed.
 */
const bestEffort = async (label, task) => {
  try {
    await task();
  } catch (error) {
    console.error(`${label} failed:`, error.message);
  }
};

module.exports = bestEffort;
