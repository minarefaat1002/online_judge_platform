const Docker = require("dockerode");
const fs = require("fs/promises");
const genericPool = require("generic-pool");
const os = require("os");
const path = require("path");
const { config } = require("./config");

const docker = new Docker({ socketPath: "/var/run/docker.sock" });
const workerInstanceId = `${os.hostname()}-${process.pid}`.replace(/[^a-zA-Z0-9_.-]/g, "-");
const pools = new Map();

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

function containerName(language, index) {
  return `oj-pool-${workerInstanceId}-${language}-${index}`;
}

function pooledWorkspaceDir(submissionId) {
  return path.posix.join(config.submissionContainerRoot, submissionId);
}

async function removeContainer(container) {
  try {
    await container.remove({ force: true });
  } catch (error) {
    if (error.statusCode !== 404) {
      throw error;
    }
  }
}

async function createPooledContainer(language, index) {
  const image = config.languageImages[language];
  if (!image) {
    throw new Error(`Unsupported language: ${language}`);
  }

  if (!config.submissionHostRoot) {
    throw new Error("SUBMISSION_HOST_ROOT is required");
  }

  await fs.mkdir(config.submissionHostRoot, { recursive: true });

  const name = containerName(language, index);
  await removeContainer(docker.getContainer(name));

  const container = await docker.createContainer({
    Image: image,
    name,
    Entrypoint: ["sleep"],
    Cmd: ["infinity"],
    WorkingDir: config.submissionContainerRoot,
    HostConfig: {
      NetworkMode: "none",
      Privileged: false,
      CapDrop: ["ALL"],
      Memory: config.maxMemoryMb * 1024 * 1024,
      NanoCpus: 1000000000,
      PidsLimit: 64,
      ReadonlyRootfs: true,
      AutoRemove: false,
      SecurityOpt: ["no-new-privileges"],
      Tmpfs: {
        "/tmp": "rw,nosuid,exec,size=128m"
      },
      Binds: [`${config.submissionHostRoot}:${config.submissionContainerRoot}:rw`]
    }
  });

  await container.start();
  return { container, index, language };
}

function createLanguagePool(language, size) {
  let nextIndex = 0;

  return genericPool.createPool(
    {
      create: () => {
        const index = nextIndex;
        nextIndex += 1;
        return createPooledContainer(language, index);
      },
      destroy: (entry) => removeContainer(entry.container)
    },
    {
      min: size,
      max: size,
      acquireTimeoutMillis: config.runnerPool.acquireTimeoutMs
    }
  );
}

async function startRunnerPools() {
  if (!config.runnerPool.enabled) {
    return;
  }

  try {
    for (const [language, size] of Object.entries(config.runnerPool.sizes)) {
      if (size < 1) {
        continue;
      }

      const pool = createLanguagePool(language, size);
      pools.set(language, pool);
      pool.start();
      await pool.ready();
      console.log(`Prewarmed ${size} ${language} runner container${size === 1 ? "" : "s"}`);
    }
  } catch (error) {
    await stopRunnerPools();
    throw error;
  }
}

async function stopRunnerPools() {
  const activePools = [...pools.values()];
  pools.clear();
  await Promise.allSettled(activePools.map(async (pool) => {
    await pool.drain();
    await pool.clear();
  }));
}

async function inspectExecExitCode(exec) {
  const result = await exec.inspect();
  return typeof result.ExitCode === "number" ? result.ExitCode : 1;
}

async function runInPooledContainer(entry, { submissionId, timeLimitMs, memoryLimitMb }) {
  const container = entry.container;
  const timeoutMs = Math.min(timeLimitMs, config.maxTimeLimitMs) + 3000;
  const startedAt = Date.now();
  let timedOut = false;

  await container.update({
    Memory: Math.min(memoryLimitMb, config.maxMemoryMb) * 1024 * 1024,
    NanoCpus: 1000000000,
    PidsLimit: 64
  });

  const exec = await container.exec({
    Cmd: ["/usr/local/bin/run.sh"],
    AttachStdout: true,
    AttachStderr: true,
    WorkingDir: pooledWorkspaceDir(submissionId),
    Env: [
      `TIME_LIMIT_MS=${Math.min(timeLimitMs, config.maxTimeLimitMs)}`,
      `MAX_OUTPUT_BYTES=${config.maxOutputBytes}`
    ]
  });

  const stream = await exec.start({ hijack: true, stdin: false });
  const logsPromise = collectStream(stream);
  const timer = setTimeout(async () => {
    timedOut = true;
    try {
      await container.restart();
    } catch (error) {
      if (error.statusCode !== 304 && error.statusCode !== 404) {
        console.error(error);
      }
    }
  }, timeoutMs);

  const logs = await logsPromise;
  clearTimeout(timer);
  const executionTimeMs = Date.now() - startedAt;

  let statusCode = timedOut ? 124 : await inspectExecExitCode(exec);
  if (timedOut) {
    statusCode = 124;
  }

  const classified = classifyExit(statusCode, timedOut);
  const failedTestName = await readFailedTestName(path.join(config.submissionContainerRoot, submissionId));

  return {
    statusCode,
    verdict: classified.verdict,
    errorMessage: classified.errorMessage,
    failedTestName,
    logs,
    executionTimeMs
  };
}

async function runSubmissionContainer(options) {
  if (!config.runnerPool.enabled) {
    throw new Error("Runner pool is disabled");
  }

  const pool = pools.get(options.language);
  if (!pool) {
    throw new Error(`No runner pool is configured for language: ${options.language}`);
  }

  const entry = await pool.acquire();
  let replaceEntry = false;
  try {
    const result = await runInPooledContainer(entry, options);
    replaceEntry = result.statusCode === 137;
    return result;
  } catch (error) {
    replaceEntry = true;
    throw error;
  } finally {
    if (replaceEntry) {
      await pool.destroy(entry);
    } else {
      await pool.release(entry);
    }
  }
}

module.exports = { runSubmissionContainer, startRunnerPools, stopRunnerPools };
