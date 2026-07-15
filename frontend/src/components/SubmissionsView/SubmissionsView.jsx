import { useEffect, useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { apiRequest } from "../../utils/api";
import { formatDate, verdictTone } from "../../utils/formatters";
import { PageHeader } from "../PageHeader";
import "../Feedback.css";
import "./SubmissionsView.css";

function formatMetric(value, unit) {
  return value !== null && value !== undefined ? `${value} ${unit}` : "-";
}

function SubmissionRow({ submission, isSelected, onSelect }) {
  const status = submission.verdict || submission.status;

  return (
    <button
      className={`submission-table-row ${isSelected ? "active" : ""}`}
      type="button"
      onClick={() => onSelect(submission.id)}
    >
      <span>{submission.problem?.title || submission.problemId}</span>
      <span><span className={`status-pill ${verdictTone(status)}`}>{status}</span></span>
      <span>{submission.language}</span>
      <span>{formatMetric(submission.executionTimeMs, "ms")}</span>
      <span>{formatMetric(submission.memoryUsedKb, "KB")}</span>
      <span>{formatDate(submission.createdAt)}</span>
    </button>
  );
}

function SubmissionDetail({ submission }) {
  if (!submission) {
    return <p>Select a submission to see details.</p>;
  }

  const status = submission.verdict || submission.status;

  return (
    <>
      <div className="submission-detail-heading">
        <h2>Submission #{submission.id.slice(0, 8)}</h2>
        <span className={`status-pill ${verdictTone(status)}`}>{status}</span>
      </div>
      <dl>
        <div><dt>Problem</dt><dd>{submission.problem?.title || submission.problemId}</dd></div>
        <div><dt>Language</dt><dd>{submission.language}</dd></div>
        <div><dt>Submitted</dt><dd>{formatDate(submission.createdAt)}</dd></div>
        <div><dt>Time</dt><dd>{formatMetric(submission.executionTimeMs, "ms")}</dd></div>
        <div><dt>Memory</dt><dd>{formatMetric(submission.memoryUsedKb, "KB")}</dd></div>
      </dl>
      {submission.errorMessage ? <pre>{submission.errorMessage}</pre> : null}
      <h3>Source code</h3>
      <pre>{submission.sourceCode}</pre>
    </>
  );
}

export function SubmissionsView() {
  const [submissions, setSubmissions] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadSubmissions() {
      setIsLoading(true);
      setError("");

      try {
        const submissionList = await apiRequest("/submissions");
        setSubmissions(submissionList);
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setIsLoading(false);
      }
    }

    loadSubmissions();
  }, []);

  async function handleSubmissionSelect(submissionId) {
    setError("");

    try {
      const submission = await apiRequest(`/submissions/${submissionId}`);
      const listItem = submissions.find((item) => item.id === submissionId);
      setSelectedSubmission({ ...listItem, ...submission });
    } catch (loadError) {
      setError(loadError.message);
    }
  }

  if (isLoading) {
    return <div className="loading"><Loader2 className="spin" size={24} /> Loading submissions</div>;
  }

  if (!submissions.length) {
    return (
      <div className="empty-state">
        <FileText size={24} />
        <p>No submissions yet.</p>
      </div>
    );
  }

  return (
    <section className="submissions-view">
      {error ? <div className="alert error">{error}</div> : null}

      <PageHeader title="Submissions" countLabel={`${submissions.length} submissions`} />

      <div className="submissions-layout">
        <div className="submission-table">
          <div className="submission-table-head">
            <span>Problem</span>
            <span>Status</span>
            <span>Language</span>
            <span>Time</span>
            <span>Memory</span>
            <span>Submitted</span>
          </div>
          {submissions.map((submission) => (
            <SubmissionRow
              key={submission.id}
              submission={submission}
              isSelected={selectedSubmission?.id === submission.id}
              onSelect={handleSubmissionSelect}
            />
          ))}
        </div>

        <aside className="submission-detail">
          <SubmissionDetail submission={selectedSubmission} />
        </aside>
      </div>
    </section>
  );
}
