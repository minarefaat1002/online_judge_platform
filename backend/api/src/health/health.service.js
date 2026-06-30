const { prisma } = require("../config/database");
const { appRedis, queueRedis } = require("../config/redis");

async function checkHealth() {
  await prisma.$queryRaw`SELECT 1`;
  await appRedis.ping();
  await queueRedis.ping();
}

module.exports = { checkHealth };
