const mongoose = require("mongoose");
const { env } = require("./env");

/** Connects to MongoDB and returns the connection. Throws on failure. */
const connectDB = async () => {
  if (!env.mongoUri) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }
  const conn = await mongoose.connect(env.mongoUri);
  console.log(`MongoDB Connected: ${conn.connection.host || "Atlas/Cloud"}`);
  return conn;
};

module.exports = connectDB;
