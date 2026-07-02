const {
  createSubmission: createSubmissionService,
  getSubmissionById,
  listSubmissions: listSubmissionsService
} = require("./submissions.service");

async function createSubmission(req, res) {
  const submission = await createSubmissionService(req.body);

  res.status(202).json({ submissionId: submission.id, status: submission.status });
}

async function getSubmission(req, res) {
  const submission = await getSubmissionById(req.params.id);
  res.json(submission);
}

async function listSubmissions(req, res) {
  const submissions = await listSubmissionsService();
  res.json(submissions);
}

module.exports = { createSubmission, getSubmission, listSubmissions };
