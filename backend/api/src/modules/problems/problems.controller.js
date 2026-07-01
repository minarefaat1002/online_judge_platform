const {
  createProblem: createProblemService,
  listProblems: listProblemsService,
  getProblemById,
  createTestCase
} = require("./problems.service");

async function createProblem(req, res) {
  const problem = await createProblemService(req.body);
  res.status(201).json(problem);
}

async function listProblems(req, res) {
  const problems = await listProblemsService();
  res.json(problems);
}

async function getProblem(req, res) {
  const problem = await getProblemById(req.params.id);
  res.json(problem);
}

async function addTestCase(req, res) {
  const testCase = await createTestCase(req.params.id, req.body);
  res.status(201).json(testCase);
}

module.exports = { createProblem, listProblems, getProblem, addTestCase };
