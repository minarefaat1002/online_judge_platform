const { Router } = require("express");
const { validateBody } = require("../../middleware/validation");
const { asyncHandler } = require("../../shared/utils/asyncHandler");
const {
  createProblem,
  listProblems,
  getProblem,
  addTestCase
} = require("./problems.controller");
const { createProblemSchema, createTestCaseSchema } = require("./problems.schema");

const problemsRouter = Router();

problemsRouter.post("/", validateBody(createProblemSchema), asyncHandler(createProblem));
problemsRouter.get("/", asyncHandler(listProblems));
problemsRouter.get("/:id", asyncHandler(getProblem));
problemsRouter.post("/:id/test-cases", validateBody(createTestCaseSchema), asyncHandler(addTestCase));

module.exports = { problemsRouter };
