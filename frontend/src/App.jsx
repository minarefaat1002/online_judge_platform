import { useState } from "react";
import { ProblemsView } from "./components/ProblemsView";
import { SubmissionsView } from "./components/SubmissionsView";
import { TopNav } from "./components/TopNav";
import "./App.css";

export default function App() {
  const [activeView, setActiveView] = useState("problems");

  return (
    <main className="app-shell">
      <TopNav activeView={activeView} onViewChange={setActiveView} />

      {activeView === "submissions" ? (
          <section className="content">
          <SubmissionsView />
        </section>
      ) : (
        <ProblemsView />
      )}
    </main>
  );
}
