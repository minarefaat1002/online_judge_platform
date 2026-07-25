const { Worker, QueueEvents } = require("bullmq");
const IORedis = require("ioredis");
const { config } = require("./config");
const { judgeSubmission } = require("./judgeSubmission");
const { startRunnerPools, stopRunnerPools } = require("./dockerRunner");

const connection = new IORedis(config.redisUrl, {
  maxRetriesPerRequest: null
});

const queueEvents = new QueueEvents("submission-judge", { connection });

queueEvents.on("failed", ({ jobId, failedReason }) => {
  console.error(`Job ${jobId} failed: ${failedReason}`);
});

let worker;

async function start() {
  await startRunnerPools();

  worker = new Worker(
    "submission-judge",
    async (job) => {
      const { submissionId } = job.data || {};
      if (!submissionId) {
        throw new Error("submissionId is required");
      }
      await judgeSubmission(submissionId, job);
    },
    {
      connection,
      concurrency: config.workerConcurrency,
      lockDuration: 30000,
      stalledInterval: 30000
    }
  );

  worker.on("ready", () => {
    console.log(`Worker listening on submission-judge with concurrency ${config.workerConcurrency}`);
  });

  worker.on("failed", (job, error) => {
    console.error(`Worker failed job ${job && job.id}:`, error);
  });
}

async function shutdown() {
  if (worker) {
    await worker.close();
  }
  await queueEvents.close();
  await connection.quit();
  await stopRunnerPools();
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

start().catch(async (error) => {
  console.error("Worker failed to start:", error);
  await shutdown();
});
