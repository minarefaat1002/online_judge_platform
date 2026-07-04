const { SUPPORTED_LANGUAGES } = require("./languages.constants");

function listLanguages(req, res) {
  res.json(SUPPORTED_LANGUAGES);
}

module.exports = { listLanguages };
