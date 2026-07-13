import "./PageHeader.css";

export function PageHeader({ title, countLabel }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        <span>{countLabel}</span>
      </div>
    </div>
  );
}
