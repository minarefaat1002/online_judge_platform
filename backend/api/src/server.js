const { app } = require("./app");
const { env } = require("./config/env");
const { logger } = require("./config/logger");

async function start() {
  app.listen(env.port, () => {
    logger.info(`API listening on port ${env.port}`);
  });
}

start().catch((error) => {
  logger.error(error);
  process.exit(1);
});
