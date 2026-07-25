const Docker = require("dockerode");
const fs = require("fs/promises");
const path = require("path");
const { config } = require("./config");

const docker = new Docker({ socketPath: "/var/run/docker.sock" });

function classifyExit(statusCode, timedOut) {
  if (timedOut || statusCode === 124) {
    return { verdict: "TIME_LIMIT_EXCEEDED", errorMessage: "Execution timed out" };
  }
  if (statusCode === 100) {
    return { verdict: "COMPILATION_ERROR", errorMessage: "Compilation failed" };
  }
  if (statusCode === 101) {
    return { verdict: "RUNTIME_ERROR", errorMessage: "Program exited with a non-zero status" };
  }
  if (statusCode === 102) {
    return { verdict: "RUNTIME_ERROR", errorMessage: "Output size limit exceeded" };
  }
  if (statusCode === 103) {
    return { verdict: "WRONG_ANSWER", errorMessage: "Output differed from expected answer" };
  }
  if (statusCode === 137) {
    return { verdict: "MEMORY_LIMIT_EXCEEDED", errorMessage: "Memory limit exceeded" };
  }
  if (statusCode !== 0) {
    return { verdict: "RUNTIME_ERROR", errorMessage: `Runner exited with status ${statusCode}` };
  }
  return { verdict: "ACCEPTED", errorMessage: null };
}

function collectStream(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

async function readFailedTestName(hostDir) {
  try {
    const value = await fs.readFile(path.join(hostDir, "outputs", "failed-test.txt"), "utf8");
    return value.trim() || null;
  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

async function runSubmissionContainer({ submissionId, language, timeLimitMs, memoryLimitMb }) {
  const image = config.languageImages[language];
  if (!image) {
    throw new Error(`Unsupported language: ${language}`);
  }

  if (!config.submissionHostRoot) {
    throw new Error("SUBMISSION_HOST_ROOT is required");
  }

  const hostDir = path.join(config.submissionHostRoot, submissionId);
  const container = await docker.createContainer({
    Image: image,
    name: `oj-${submissionId}-${Date.now()}`,
    Env: [
      `TIME_LIMIT_MS=${Math.min(timeLimitMs, config.maxTimeLimitMs)}`,
      `MAX_OUTPUT_BYTES=${config.maxOutputBytes}`
    ],
    WorkingDir: "/sandbox/workspace",
    HostConfig: {
      NetworkMode: "none",
      Privileged: false,
      CapDrop: ["ALL"],
      Memory: Math.min(memoryLimitMb, config.maxMemoryMb) * 1024 * 1024,
      NanoCpus: 1000000000,
      PidsLimit: 64,
      ReadonlyRootfs: true,
      AutoRemove: true,
      SecurityOpt: ["no-new-privileges"],
      Tmpfs: {
        "/tmp": "rw,nosuid,exec,size=128m"
      },
      Binds: [`${hostDir}:/sandbox/workspace:rw`]
    }
  });

  let timedOut = false;
  const logStream = await container.attach({ stream: true, stdout: true, stderr: true });
  const logsPromise = collectStream(logStream);
  const timeoutMs = Math.min(timeLimitMs, config.maxTimeLimitMs) + 3000;
  const timer = setTimeout(async () => {
    timedOut = true;
    try {
      await container.kill();
    } catch (error) {
      if (error.statusCode !== 304 && error.statusCode !== 404) {
        console.error(error);
      }
    }
  }, timeoutMs);

  const startedAt = Date.now();
  await container.start();
  const waitResult = await container.wait();
  clearTimeout(timer);
  const logs = await logsPromise;
  const executionTimeMs = Date.now() - startedAt;
  const classified = classifyExit(waitResult.StatusCode, timedOut);
  const failedTestName = await readFailedTestName(path.join(config.submissionContainerRoot, submissionId));

  return {
    statusCode: waitResult.StatusCode,
    verdict: classified.verdict,
    errorMessage: classified.errorMessage,
    failedTestName,
    logs,
    executionTimeMs
  };
}

module.exports = { runSubmissionContainer };
