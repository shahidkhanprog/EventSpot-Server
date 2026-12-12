/**
 * Process entry point: validates configuration, connects to MongoDB and
 * starts the HTTP server. The Express app itself lives in app.js.
 */
const mongoose = require("mongoose");
const { env, assertRequiredEnv } = require("./config/env");
const connectDB = require("./config/db");
const { verifyEmailTransport } = require("./services/emailService");
const createApp = require("./app");

const app = createApp();

const start = async () => {
  try {
    assertRequiredEnv();
    await connectDB();
  } catch (error) {
    console.error(`Startup Error: ${error.message}`);
    process.exit(1);
  }

  verifyEmailTransport();

  const server = app.listen(env.port, () => {
    console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  process.on("unhandledRejection", (err) => {
    console.error(`Unhandled rejection: ${err.message}`);
    server.close(() => process.exit(1));
  });
};

start();

// Exported for serverless platforms (Vercel) and tests
module.exports = app;
