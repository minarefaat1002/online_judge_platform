const { Queue } = require("bullmq");
const { queueRedis } = require("./redis");
const { SUBMISSION_QUEUE_NAME } = require("../shared/constants/queues");

const submissionQueue = new Queue(SUBMISSION_QUEUE_NAME, {
  connection: queueRedis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 1000 },
    removeOnComplete: { age: 3600, count: 1000 },
    removeOnFail: { age: 86400 }
  }
});

module.exports = { submissionQueue };
