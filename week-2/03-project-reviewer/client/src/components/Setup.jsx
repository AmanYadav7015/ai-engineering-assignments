import React, { useState } from "react";
import { api } from "../api.js";

const emptyRubric = { title: "", assignmentInstructions: "", criteria: "Functionality: All endpoints work as described\nValidation: Inputs are validated before writes\nError handling: 404/500 handled without leaking internals\nCode organization: Routes, controllers and models are separated" };
const emptySub = { rubricId: "", projectName: "", summary: "", codeExcerpt: "" };

export default function Setup({ rubrics, onSaved }) {
  const [rubric, setRubric] = useState(emptyRubric);
  const [sub, setSub] = useState(emptySub);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(path, body, reset) {
    setBusy(true);
    setError("");
    try {
      const created = await api(path, "POST", body);
      reset();
      await onSaved(path === "/submissions" ? created : null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Setup</h1>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="two">
        <section className="panel">
          <h2>New rubric</h2>
          <form onSubmit={(e) => {
            e.preventDefault();
            const criteria = rubric.criteria.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
              const [name, ...rest] = l.split(":");
              return { name: name.trim(), description: rest.join(":").trim() };
            });
            save("/rubrics", { ...rubric, criteria }, () => setRubric(emptyRubric));
          }}>
            <label>Title<input required value={rubric.title} onChange={(e) => setRubric({ ...rubric, title: e.target.value })} /></label>
            <label>Assignment instructions<textarea required value={rubric.assignmentInstructions} onChange={(e) => setRubric({ ...rubric, assignmentInstructions: e.target.value })} /></label>
            <label>Criteria (one per line, "Name: description")<textarea required value={rubric.criteria} onChange={(e) => setRubric({ ...rubric, criteria: e.target.value })} /></label>
            <button disabled={busy}>Save rubric</button>
          </form>
        </section>
        <section className="panel">
          <h2>New submission (synthetic)</h2>
          <form onSubmit={(e) => { e.preventDefault(); save("/submissions", sub, () => setSub(emptySub)); }}>
            <label>Rubric
              <select required value={sub.rubricId} onChange={(e) => setSub({ ...sub, rubricId: e.target.value })}>
                <option value="">Select a rubric</option>
                {rubrics.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
              </select>
            </label>
            <label>Project name<input required value={sub.projectName} onChange={(e) => setSub({ ...sub, projectName: e.target.value })} /></label>
            <label>Summary<textarea required value={sub.summary} onChange={(e) => setSub({ ...sub, summary: e.target.value })} /></label>
            <label>Code excerpt (optional)<textarea value={sub.codeExcerpt} onChange={(e) => setSub({ ...sub, codeExcerpt: e.target.value })} style={{ fontFamily: "ui-monospace, monospace" }} /></label>
            <button disabled={busy}>Save submission</button>
          </form>
        </section>
      </div>
    </>
  );
}
