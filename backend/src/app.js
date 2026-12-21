const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const path = require("node:path");
const { rateLimit } = require("express-rate-limit");
const swaggerUi = require("swagger-ui-express");
const env = require("./config/env");
const authRoutes = require("./routes/authRoutes");
const monitorRoutes = require("./routes/monitorRoutes");
const incidentRoutes = require("./routes/incidentRoutes");
const alertRoutes = require("./routes/alertRoutes");
const statusRoutes = require("./routes/statusRoutes");
const openapi = require("./docs/openapi");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandlers");

function createRateLimiter(limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.NODE_ENV === "test" ? 1000 : limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler(req, res) {
      return res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests. Please try again later.",
        },
      });
    },
  });
}

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: "16kb" }));
app.use(cookieParser());
app.use("/api", createRateLimiter(100));

app.get("/api/v1/health", (req, res) => res.status(200).json({ status: "ok" }));
app.use("/api/v1/auth", createRateLimiter(10), authRoutes);
app.use("/api/v1/monitors", monitorRoutes);
app.use("/api/v1/incidents", incidentRoutes);
app.use("/api/v1/alerts", alertRoutes);
app.use("/api/v1/status", statusRoutes);
app.get("/api/docs.json", (req, res) => res.json(openapi));
app.use(
  "/api/docs",
  swaggerUi.serve,
  swaggerUi.setup(openapi, { explorer: true }),
);

const frontendBuild = path.resolve(__dirname, "../../frontend/dist");
if (env.NODE_ENV === "production") {
  app.use(express.static(frontendBuild));
  app.get("*path", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    return res.sendFile(path.join(frontendBuild, "index.html"));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
