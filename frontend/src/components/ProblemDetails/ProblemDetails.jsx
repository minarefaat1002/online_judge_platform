import "./ProblemDetails.css";

export function ProblemDetails({ problem }) {
  return (
    <section className="problem-details">
      <div className="problem-heading">
        <h1>{problem.title}</h1>
        <div className="limits">
          <span>{problem.timeLimitMs} ms</span>
          <span>{problem.memoryLimitMb} MB</span>
        </div>
      </div>

      <article className="statement">{problem.statement}</article>

      <div className="examples">
        <h2>Examples</h2>
        {problem.examples?.map((example) => (
          <div className="example" key={example.id || example.order}>
            <div>
              <h3>Input</h3>
              <pre>{example.input}</pre>
            </div>
            <div>
              <h3>Output</h3>
              <pre>{example.output}</pre>
            </div>
            {example.explanation ? <p>{example.explanation}</p> : null}
          </div>
        ))}
      </div>
    </section>
  );
}
