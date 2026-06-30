const { logger } = require("../config/logger");

function errorMiddleware(error, req, res, next) {
  const status = error.status || 500;
  const message = status === 500 ? "Internal server error" : error.message;

  if (status === 500) {
    logger.error(error);
  }

  res.status(status).json({ error: message });
}

module.exports = { errorMiddleware };
