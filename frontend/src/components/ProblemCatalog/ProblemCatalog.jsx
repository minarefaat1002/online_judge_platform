import { PageHeader } from "../PageHeader";
import "./ProblemCatalog.css";

function ProblemRow({ problem, onSelect }) {
  return (
    <button className="problem-table-row" type="button" onClick={() => onSelect(problem.id)}>
      <span className="table-title">
        <strong>{problem.title}</strong>
        <small>{problem.statement}</small>
      </span>
      <span>{problem.timeLimitMs} ms / {problem.memoryLimitMb} MB</span>
    </button>
  );
}

export function ProblemCatalog({ problems, onSelect }) {
  return (
    <section className="catalog">
      <PageHeader title="Problems" countLabel={`${problems.length} problems`} />

      <div className="problem-table">
        <div className="problem-table-head">
          <span>Title</span>
          <span>Limit</span>
        </div>
        {problems.map((problem) => (
          <ProblemRow key={problem.id} problem={problem} onSelect={onSelect} />
        ))}
      </div>
    </section>
  );
}
