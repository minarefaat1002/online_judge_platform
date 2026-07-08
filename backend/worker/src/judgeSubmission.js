const fs = require("fs/promises");
const path = require("path");
const { PrismaClient } = require("@prisma/client");
const { config } = require("./config");
const { runSubmissionContainer } = require("./dockerRunner");

const prisma = new PrismaClient();

const sourceFiles = {
  cpp: "main.cpp",
  python: "main.py",
  javascript: "main.js"
};

async function writeSubmissionFiles(submission, testCases, workspaceDir) {
  await fs.mkdir(path.join(workspaceDir, "source"), { recursive: true });
  await fs.mkdir(path.join(workspaceDir, "tests"), { recursive: true });
  await fs.mkdir(path.join(workspaceDir, "expected"), { recursive: true });
  await fs.mkdir(path.join(workspaceDir, "outputs"), { recursive: true });

  await fs.writeFile(
    path.join(workspaceDir, "source", sourceFiles[submission.language]),
    submission.sourceCode,
    "utf8"
  );

  for (const [index, testCase] of testCases.entries()) {
    const name = String(index + 1).padStart(4, "0");

    await fs.writeFile(path.join(workspaceDir, "tests", `${name}.in`), testCase.input, "utf8");
    await fs.writeFile(
      path.join(workspaceDir, "expected", `${name}.out`),
      testCase.expectedOutput,
      "utf8"
    );
  }
}

function testCaseFileName(index) {
  return String(index + 1).padStart(4, "0");
}

async function readOutput(workspaceDir, index) {
  const name = testCaseFileName(index);
  try {
    return await fs.readFile(path.join(workspaceDir, "outputs", `${name}.out`), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return "";
    }
    throw error;
  }
}

async function finalizeSubmission(submissionId, data) {
  await prisma.submission.update({
    where: { id: submissionId },
    data: {
      ...data,
      finishedAt: new Date()
    }
  });
}

async function judgeSubmission(submissionId, job) {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: {
      problem: {
        include: {
          testCases: {
            orderBy: [{ order: "asc" }, { createdAt: "asc" }]
          }
        }
      }
    }
  });

  if (!submission) {
    throw new Error(`Submission not found: ${submissionId}`);
  }

  const image = config.languageImages[submission.language];
  if (!image) {
    await finalizeSubmission(submission.id, {
      status: "INTERNAL_ERROR",
      verdict: "INTERNAL_ERROR",
      errorMessage: `Unsupported language: ${submission.language}`
    });
    return;
  }

  const workspaceDir = path.join(config.submissionContainerRoot, submission.id);
  await fs.rm(workspaceDir, { recursive: true, force: true });
  await writeSubmissionFiles(submission, submission.problem.testCases, workspaceDir);

  try {
    await prisma.submission.update({
      where: { id: submission.id },
      data: { status: "COMPILING", startedAt: new Date() }
    });
    await job.updateProgress({ status: "COMPILING" });

    await prisma.submission.update({
      where: { id: submission.id },
      data: { status: "RUNNING" }
    });
    await job.updateProgress({ status: "RUNNING" });

    const run = await runSubmissionContainer({
      submissionId: submission.id,
      language: submission.language,
      timeLimitMs: submission.problem.timeLimitMs,
      memoryLimitMb: submission.problem.memoryLimitMb
    });

    if (run.verdict) {
      const failedIndex = run.failedTestName
        ? submission.problem.testCases.findIndex((_, index) => testCaseFileName(index) === run.failedTestName)
        : -1;

      if (run.failedTestName && failedIndex === -1) {
        throw new Error(`Runner reported unknown failed test: ${run.failedTestName}`);
      }

      const failedTestCase =
        run.verdict !== "ACCEPTED" && failedIndex !== -1
          ? submission.problem.testCases[failedIndex]
          : null;
      const failedOutput = failedTestCase ? await readOutput(workspaceDir, failedIndex) : "";

      await prisma.$transaction(async (tx) => {
        if (failedTestCase) {
          await tx.testCaseResult.upsert({
            where: {
              submissionId: submission.id
            },
            create: {
              submissionId: submission.id,
              testCaseId: failedTestCase.id,
              verdict: run.verdict,
              output: failedOutput.slice(0, 4000),
              errorMessage: run.errorMessage
            },
            update: {
              verdict: run.verdict,
              output: failedOutput.slice(0, 4000),
              errorMessage: run.errorMessage
            }
          });
        }

        await tx.submission.update({
          where: { id: submission.id },
          data: {
            status: "COMPLETED",
            verdict: run.verdict,
            executionTimeMs: run.executionTimeMs,
            errorMessage: run.errorMessage || run.logs.slice(0, 4000),
            finishedAt: new Date()
          }
        });
      });
      await job.updateProgress({ status: "COMPLETED", verdict: run.verdict });
      return;
    }

    throw new Error("Runner did not return a verdict");
  } catch (error) {
    console.error(error);
    await finalizeSubmission(submission.id, {
      status: "INTERNAL_ERROR",
      verdict: "INTERNAL_ERROR",
      errorMessage: error.message
    });
    await job.updateProgress({ status: "INTERNAL_ERROR" });
    throw error;
  } finally {
    await fs.rm(workspaceDir, { recursive: true, force: true });
  }
}

module.exports = { judgeSubmission };
