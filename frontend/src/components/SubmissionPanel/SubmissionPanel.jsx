import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { Code2, Loader2, Play } from "lucide-react";
import { DEFAULT_CODE } from "../../constants/defaultCode";
import { apiRequest } from "../../utils/api";
import { verdictTone } from "../../utils/formatters";
import { StatusIcon } from "../StatusIcon";
import "../Feedback.css";
import "./SubmissionPanel.css";

export function SubmissionPanel({ problemId, languages }) {
  const initialLanguage = languages[0] || "javascript";
  const [language, setLanguage] = useState(initialLanguage);
  const [sourceCode, setSourceCode] = useState(DEFAULT_CODE[initialLanguage] || "");
  const [submission, setSubmission] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const nextLanguage = languages.includes(language) ? language : (languages[0] || "javascript");
    setLanguage(nextLanguage);
    setSourceCode((current) => current || DEFAULT_CODE[nextLanguage] || "");
  }, [languages, language]);

  useEffect(() => {
    if (!submission?.id || ["COMPLETED", "INTERNAL_ERROR"].includes(submission.status)) return undefined;

    const intervalId = window.setInterval(async () => {
      try {
        const nextSubmission = await apiRequest(`/submissions/${submission.id}`);
        setSubmission(nextSubmission);
      } catch (pollError) {
        setError(pollError.message);
        window.clearInterval(intervalId);
      }
    }, 1500);

    return () => window.clearInterval(intervalId);
  }, [submission?.id, submission?.status]);

  function handleLanguageChange(nextLanguage) {
    setLanguage(nextLanguage);
    setSourceCode(DEFAULT_CODE[nextLanguage] || "");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSubmission(null);

    try {
      const created = await apiRequest("/submissions", {
        method: "POST",
        body: JSON.stringify({ problemId, language, sourceCode })
      });
      setSubmission({ id: created.submissionId, status: created.status });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <aside className="submission-panel">
      <div className="panel-title">
        <Code2 size={20} />
        <h2>Submit Solution</h2>
      </div>

      <form onSubmit={handleSubmit}>
        <label htmlFor="language">Language</label>
        <select id="language" value={language} onChange={(event) => handleLanguageChange(event.target.value)}>
          {languages.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>

        <label htmlFor="source-code">Source code</label>
        <div className="code-editor" id="source-code">
          <Editor
            height="100%"
            language={language}
            theme="vs-dark"
            value={sourceCode}
            onChange={(value) => setSourceCode(value || "")}
            options={{
              automaticLayout: true,
              fontSize: 14,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              tabSize: 2,
              wordWrap: "on"
            }}
          />
        </div>

        <button className="submit-button" disabled={isSubmitting || !sourceCode.trim()} type="submit">
          {isSubmitting ? <Loader2 className="spin" size={18} /> : <Play size={18} />}
          <span>{isSubmitting ? "Submitting" : "Submit"}</span>
        </button>
      </form>

      {error ? <div className="alert error">{error}</div> : null}

      {submission ? (
        <div className={`submission-result ${verdictTone(submission.verdict || submission.status)}`}>
          <div>
            <StatusIcon status={submission.verdict || submission.status} />
            <strong>{submission.verdict || submission.status}</strong>
          </div>
          <small>{submission.id}</small>
          {submission.executionTimeMs !== null && submission.executionTimeMs !== undefined ? (
            <p>{submission.executionTimeMs} ms, {submission.memoryUsedKb || 0} KB</p>
          ) : null}
          {submission.errorMessage ? <pre>{submission.errorMessage}</pre> : null}
        </div>
      ) : null}
    </aside>
  );
}
