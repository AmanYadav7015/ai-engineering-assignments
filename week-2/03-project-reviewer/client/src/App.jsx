import React, { useEffect, useState } from "react";
import { api } from "./api.js";
import SubmissionDetail from "./components/SubmissionDetail.jsx";
import Setup from "./components/Setup.jsx";

export default function App() {
  const [page, setPage] = useState("Dashboard");
  const [submissions, setSubmissions] = useState(null);
  const [rubrics, setRubrics] = useState([]);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const [s, r] = await Promise.all([api("/submissions"), api("/rubrics")]);
      setSubmissions(s);
      setRubrics(r);
      setSelected((id) => id || s[0]?._id || "");
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="layout">
      <aside>
        <div className="brand">ReviewDesk <span>AI</span></div>
        <small>INSTRUCTOR DASHBOARD</small>
        <nav>
          {["Dashboard", "Setup"].map((p) => (
            <button key={p} className={page === p ? "active" : ""} onClick={() => setPage(p)}>{p}</button>
          ))}
        </nav>
        <footer>Week 2 · Assignment 03</footer>
      </aside>
      <main style={{ maxWidth: 1250 }}>
        {error && <p role="alert" className="error">{error} <button className="secondary" onClick={load}>Retry</button></p>}
        {page === "Setup" && <Setup rubrics={rubrics} onSaved={async (sub) => { await load(); if (sub) { setSelected(sub._id); setPage("Dashboard"); } }} />}
        {page === "Dashboard" && (
          <>
            <h1>Submission reviews</h1>
            {!submissions && !error && <p className="muted">Loading…</p>}
            {submissions && !submissions.length && <p className="muted">No submissions yet. Add a rubric and a submission in Setup.</p>}
            {!!submissions?.length && (
              <div className="dash">
                <div className="sublist">
                  {submissions.map((s) => (
                    <button key={s._id} className={`subitem ${s._id === selected ? "active" : ""}`} onClick={() => setSelected(s._id)}>
                      <strong>{s.projectName}</strong>
                      <span className={`chip status-${s.status}`} style={{ alignSelf: "flex-start" }}>{s.status}</span>
                      <small className="muted">{s.rubricId?.title}</small>
                    </button>
                  ))}
                </div>
                {selected && <SubmissionDetail key={selected} id={selected} onChange={load} />}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
