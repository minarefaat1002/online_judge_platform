const { Router } = require("express");
const { validateBody } = require("../../middleware/validation");
const { asyncHandler } = require("../../shared/utils/asyncHandler");
const { createSubmission, getSubmission, listSubmissions } = require("./submissions.controller");
const { createSubmissionSchema } = require("./submissions.schema");

const submissionsRouter = Router();

submissionsRouter.post("/", validateBody(createSubmissionSchema), asyncHandler(createSubmission));
submissionsRouter.get("/", asyncHandler(listSubmissions));
submissionsRouter.get("/:id", asyncHandler(getSubmission));

module.exports = { submissionsRouter };
