/**
 * Builds the Express application. It does not connect to the database or
 * start listening, so it can be reused by server.js, serverless hosts and tests.
 */
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const helmet = require("helmet");

const { env } = require("./config/env");
const ApiError = require("./utils/ApiError");
const routes = require("./routes");
const errorHandler = require("./middleware/errorHandler");
const { notFound } = errorHandler;
const { apiLimiter, authLimiter } = require("./middleware/rateLimiters");
const { version } = require("./package.json");

const createApp = () => {
  const app = express();

  // Required to read the real client IP behind a proxy (e.g. Vercel)
  app.set("trust proxy", 1);

  // CORS must run before the rate limiters so blocked requests still get headers
  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser clients (no Origin header) and whitelisted origins
        if (!origin || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(
          new ApiError(
            403,
            "The CORS policy for this site does not allow access from the specified Origin."
          ),
          false
        );
      },
      credentials: true,
    })
  );

  app.use(helmet());
  app.use("/api/", apiLimiter);
  app.use("/api/auth", authLimiter);

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  if (env.isDevelopment) app.use(morgan("dev"));

  app.get("/", (req, res) => {
    res.json({
      message: `${env.brand.name} API`,
      version,
      status: "running",
    });
  });

  app.use("/api", routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

module.exports = createApp;
