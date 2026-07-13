import { useEffect, useState } from "react";
import { ArrowLeft, FileText, Loader2 } from "lucide-react";
import { apiRequest } from "../../utils/api";
import { ProblemCatalog } from "../ProblemCatalog";
import { ProblemDetails } from "../ProblemDetails";
import { SubmissionPanel } from "../SubmissionPanel";
import "../Feedback.css";
import "./ProblemsView.css";

export function ProblemsView() {
  const [problems, setProblems] = useState([]);
  const [selectedProblemId, setSelectedProblemId] = useState("");
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [languages, setLanguages] = useState(["javascript", "python", "cpp"]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadInitialData() {
      setIsLoading(true);
      setError("");

      try {
        const [problemList, languageList] = await Promise.all([
          apiRequest("/problems"),
          apiRequest("/languages")
        ]);
        setProblems(problemList);
        setLanguages(languageList.length ? languageList : ["javascript", "python", "cpp"]);
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setIsLoading(false);
      }
    }

    loadInitialData();
  }, []);

  useEffect(() => {
    if (!selectedProblemId) {
      setSelectedProblem(null);
      return;
    }

    async function loadProblem() {
      setError("");
      setSelectedProblem(null);

      try {
        const problem = await apiRequest(`/problems/${selectedProblemId}`);
        setSelectedProblem(problem);
      } catch (loadError) {
        setError(loadError.message);
      }
    }

    loadProblem();
  }, [selectedProblemId]);

  return (
    <section className={`content ${selectedProblem ? "coding-content" : ""}`}>
      {error ? <div className="alert error">{error}</div> : null}

      {isLoading ? (
        <div className="loading"><Loader2 className="spin" size={24} /> Loading problems</div>
      ) : selectedProblem ? (
        <>
          <button className="back-button" type="button" onClick={() => setSelectedProblemId("")}>
            <ArrowLeft size={16} />
            <span>Back to Problems</span>
          </button>
          <div className="problem-layout">
            <ProblemDetails problem={selectedProblem} />
            <SubmissionPanel problemId={selectedProblem.id} languages={languages} />
          </div>
        </>
      ) : problems.length ? (
        <ProblemCatalog problems={problems} onSelect={setSelectedProblemId} />
      ) : (
        <div className="empty-state">
          <FileText size={24} />
          <p>No problems found.</p>
        </div>
      )}
    </section>
  );
}
