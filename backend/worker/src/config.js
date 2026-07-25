const maxMemoryMb = Number(process.env.MAX_MEMORY_MB || 512);

function numberFromEnv(name, fallback) {
  const value = Number(process.env[name] || fallback);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

const config = {
  databaseUrl: process.env.DATABASE_URL,
  redisUrl: process.env.REDIS_URL || "redis://redis:6379",
  workerConcurrency: Number(process.env.WORKER_CONCURRENCY || 2),
  maxMemoryMb,
  maxMemoryBytes: maxMemoryMb * 1024 * 1024,
  maxTimeLimitMs: Number(process.env.MAX_TIME_LIMIT_MS || 10000),
  maxOutputBytes: Number(process.env.MAX_OUTPUT_BYTES || 1048576),
  submissionContainerRoot: process.env.SUBMISSION_CONTAINER_ROOT || "/workspace/submissions",
  submissionHostRoot: process.env.SUBMISSION_HOST_ROOT,
  languageImages: {
    cpp: "online-judge-cpp-runner",
    python: "online-judge-python-runner",
    javascript: "online-judge-javascript-runner"
  },
  runnerPool: {
    enabled: process.env.RUNNER_POOL_ENABLED !== "false",
    acquireTimeoutMs: numberFromEnv("RUNNER_POOL_ACQUIRE_TIMEOUT_MS", 30000),
    sizes: {
      cpp: numberFromEnv("CPP_POOL_SIZE", 1),
      python: numberFromEnv("PYTHON_POOL_SIZE", 1),
      javascript: numberFromEnv("JAVASCRIPT_POOL_SIZE", 1)
    }
  }
};

module.exports = { config };
