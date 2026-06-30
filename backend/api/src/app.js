const express = require("express");
const { errorMiddleware } = require("./middleware/error");
const { healthRouter } = require("./health/health.routes");
const { languagesRouter } = require("./modules/languages/languages.routes");
const { problemsRouter } = require("./modules/problems/problems.routes");
const { submissionsRouter } = require("./modules/submissions/submissions.routes");
const { env } = require("./config/env");

const app = express();

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", env.webOrigin);
  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  return next();
});

app.use(express.json({ limit: "2mb" }));

app.use("/health", healthRouter);
app.use("/languages", languagesRouter);
app.use("/problems", problemsRouter);
app.use("/submissions", submissionsRouter);

if (env.enableQueueDashboard) {
  const { createQueueDashboard } = require("./admin/queues.dashboard");
  app.use("/admin/queues", createQueueDashboard());
}

app.use(errorMiddleware);

module.exports = { app };
