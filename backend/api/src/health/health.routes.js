const { Router } = require("express");
const { asyncHandler } = require("../shared/utils/asyncHandler");
const { healthCheck } = require("./health.controller");

const healthRouter = Router();

healthRouter.get("/", asyncHandler(healthCheck));

module.exports = { healthRouter };
