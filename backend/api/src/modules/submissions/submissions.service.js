const { prisma } = require("../../config/database");
const { submissionQueue } = require("../../config/queue");
const { env } = require("../../config/env");
const { HttpError } = require("../../shared/errors/httpError");

async function createSubmission(data) {
  if (!env.allowedLanguages.has(data.language)) {
    throw new HttpError(400, "language must be one of: cpp, python, javascript");
  }

  const problem = await prisma.problem.findUnique({
    where: { id: data.problemId },
    include: { _count: { select: { testCases: true } } }
  });

  if (!problem) {
    throw new HttpError(404, "Problem not found");
  }

  if (problem._count.testCases === 0) {
    throw new HttpError(400, "Problem has no test cases");
  }

  const submission = await prisma.submission.create({
    data: {
      problemId: data.problemId,
      language: data.language,
      sourceCode: data.sourceCode,
      status: "QUEUED"
    }
  });

  await submissionQueue.add("judge", { submissionId: submission.id }, { jobId: submission.id });

  return submission;
}

async function getSubmissionById(id) {
  const submission = await prisma.submission.findUnique({
    where: { id },
    include: {
      result: {
        select: {
          testCaseId: true,
          verdict: true,
          executionTimeMs: true,
          memoryUsedKb: true,
          errorMessage: true
        }
      }
    }
  });

  if (!submission) {
    throw new HttpError(404, "Submission not found");
  }

  const { result, ...submissionData } = submission;
  return { ...submissionData, results: result ? [result] : [] };
}

async function listSubmissions() {
  return prisma.submission.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      problem: {
        select: {
          id: true,
          title: true
        }
      }
    }
  });
}

module.exports = { createSubmission, getSubmissionById, listSubmissions };
