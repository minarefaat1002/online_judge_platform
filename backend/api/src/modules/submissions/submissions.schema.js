const { z } = require("zod");

const createSubmissionSchema = z.object({
  problemId: z.string().trim().min(1, "problemId is required"),
  language: z
    .string()
    .trim()
    .min(1, "language is required")
    .transform((value) => value.toLowerCase()),
  sourceCode: z.string().trim().min(1, "sourceCode is required")
});

module.exports = { createSubmissionSchema };
