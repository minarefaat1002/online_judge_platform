import { Code2 } from "lucide-react";
import "./TopNav.css";

export function TopNav({ activeView, onViewChange }) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark"><Code2 size={18} /></span>
        <strong>JudgeHub</strong>
      </div>
      <nav className="topnav" aria-label="Main navigation">
        <button
          className={activeView === "problems" ? "active" : ""}
          type="button"
          onClick={() => onViewChange("problems")}
        >
          Problems
        </button>
        <button
          className={activeView === "submissions" ? "active" : ""}
          type="button"
          onClick={() => onViewChange("submissions")}
        >
          Submissions
        </button>
      </nav>
    </header>
  );
}
