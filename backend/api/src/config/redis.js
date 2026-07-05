const IORedis = require("ioredis");
const { env } = require("./env");

const queueRedis = new IORedis(env.redisUrl, {
  maxRetriesPerRequest: null
});

const appRedis = new IORedis(env.redisUrl, {
  maxRetriesPerRequest: 1
});

module.exports = { queueRedis, appRedis };
