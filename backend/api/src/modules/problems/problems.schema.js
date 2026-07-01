const { z } = require("zod");

const problemExampleSchema = z.object({
  input: z.string().trim().min(1, "input is required"),
  output: z.string().trim().min(1, "output is required"),
  explanation: z.string().trim().min(1).optional(),
  order: z.coerce.number().int().default(0)
});

const createProblemSchema = z.object({
  title: z.string().trim().min(1, "title is required"),
  statement: z.string().trim().min(1, "statement is required"),
  timeLimitMs: z.coerce.number().int().positive().default(2000),
  memoryLimitMb: z.coerce.number().int().positive().default(256),
  examples: z.array(problemExampleSchema).length(3, "examples must contain exactly 3 items")
});

const createTestCaseSchema = z.object({
  input: z.string().min(1, "input is required"),
  expectedOutput: z.string().min(1, "expectedOutput is required"),
  isHidden: z.boolean().default(true),
  order: z.coerce.number().int().default(0)
});

module.exports = { createProblemSchema, createTestCaseSchema };
