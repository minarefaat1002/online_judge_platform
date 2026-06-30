const { SUPPORTED_LANGUAGES } = require("../shared/constants/languages");

const env = {
  port: Number(process.env.API_PORT || 4000),
  databaseUrl: process.env.DATABASE_URL,
  redisUrl: process.env.REDIS_URL || "redis://redis:6379",
  webOrigin: process.env.WEB_ORIGIN || "http://localhost:5173",
  enableQueueDashboard: process.env.ENABLE_QUEUE_DASHBOARD === "true",
  allowedLanguages: new Set(SUPPORTED_LANGUAGES)
};

module.exports = { env };
