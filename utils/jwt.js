const jwt = require("jsonwebtoken");
const { env } = require("../config/env");

const generateToken = (userId) =>
  jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

const generateResetToken = (email) =>
  jwt.sign({ email }, env.jwtSecret, { expiresIn: env.resetTokenExpiresIn });

/** Returns the decoded payload, or null when the token is invalid or expired. */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, env.jwtSecret);
  } catch {
    return null;
  }
};

module.exports = { generateToken, generateResetToken, verifyToken };
