const { prisma } = require("../../config/database");
const { HttpError } = require("../../shared/errors/httpError");

async function createProblem(data) {
  const { examples, ...problemData } = data;

  return prisma.problem.create({
    data: {
      ...problemData,
      examples: { create: examples }
    },
    include: {
      examples: { orderBy: { order: "asc" } }
    }
  });
}

async function listProblems() {
  return prisma.problem.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      statement: true,
      timeLimitMs: true,
      memoryLimitMb: true,
      createdAt: true
    }
  });
}

async function getProblemById(id) {
  const problem = await prisma.problem.findUnique({
    where: { id },
    include: {
      examples: {
        orderBy: { order: "asc" }
      }
    }
  });

  if (!problem) {
    throw new HttpError(404, "Problem not found");
  }

  return problem;
}

async function createTestCase(problemId, data) {
  const problem = await prisma.problem.findUnique({ where: { id: problemId } });
  if (!problem) {
    throw new HttpError(404, "Problem not found");
  }

  return prisma.testCase.create({
    data: {
      problemId: problem.id,
      input: data.input,
      expectedOutput: data.expectedOutput,
      isHidden: data.isHidden,
      order: data.order
    },
    select: { id: true, problemId: true, isHidden: true, order: true, createdAt: true }
  });
}

module.exports = { createProblem, listProblems, getProblemById, createTestCase };
