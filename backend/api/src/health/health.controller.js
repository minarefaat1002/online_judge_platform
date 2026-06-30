const { checkHealth } = require("./health.service");

async function healthCheck(req, res) {
  await checkHealth();
  res.json({ status: "ok" });
}

module.exports = { healthCheck };
