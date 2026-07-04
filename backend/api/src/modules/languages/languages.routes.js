const { Router } = require("express");
const { listLanguages } = require("./languages.controller");

const languagesRouter = Router();

languagesRouter.get("/", listLanguages);

module.exports = { languagesRouter };
