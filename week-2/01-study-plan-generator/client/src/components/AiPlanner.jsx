import React, { useState } from "react";
import { api } from "../services/api.js";

// Preview → (edit) → confirm. Preview and Regenerate never save anything;
// only "Save this plan" calls /plans/confirm.
export default function AiPlanner({ goals, onSaved }) {
  const [goalId, setGoalId] = useState("");
  const [preview, setPreview] = useState(null); // { days, availableHours, goalVersion, previewId, generatedPlan }
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("idle"); // idle | generating | saving | saved
  const [error, setError] = useState("");

  const activeGoals = goals.filter((g) => g.status === "active");
  const busy = status === "generating" || status === "saving";

  function selectGoal(id) {
    // A preview belongs to one goal: drop it when the goal changes.
    setGoalId(id);
    setPreview(null);
    setDraft("");
    setError("");
    setStatus("idle");
  }

  async function generate() {
    if (!goalId || busy) return;
    setStatus("generating");
    setError("");
    try {
      const data = await api("/plans/preview", "POST", { goalId });
      setPreview(data);
      setDraft(data.generatedPlan);
      setStatus("idle");
    } catch (e) {
      setError(e.message);
      setStatus("idle");
    }
  }

  async function confirm() {
    if (!preview || busy) return;
    setStatus("saving");
    setError("");
    try {
      await api("/plans/confirm", "POST", {
        goalId,
        goalVersion: preview.goalVersion,
        previewId: preview.previewId,
        generatedPlan: draft,
      });
      setStatus("saved");
      onSaved();
    } catch (e) {
      setError(e.message);
      setStatus("idle");
    }
  }

  return (
    <section className="panel ai-panel">
      <div className="panel-head">
        <h2>✨ AI study plan</h2>
        <span className="hint">Preview first. Nothing is saved until you approve it.</span>
      </div>
      <div className="row">
        <label className="grow">
          Study goal
          <select value={goalId} disabled={busy} onChange={(e) => selectGoal(e.target.value)}>
            <option value="">Select an active goal</option>
            {activeGoals.map((g) => (
              <option key={g._id} value={g._id}>
                {g.subject} · due {g.deadline.slice(0, 10)} · {g.hoursPerDay} h/day
              </option>
            ))}
          </select>
        </label>
        <button type="button" disabled={!goalId || busy} onClick={generate}>
          {status === "generating" ? "Generating…" : preview ? "↻ Regenerate" : "Preview plan"}
        </button>
      </div>

      {error && <p role="alert" className="error">{error}</p>}
      {status === "generating" && <p role="status" className="muted">Asking Gemini for a plan…</p>}

      {preview && (
        <div className="preview">
          <div className="chips">
            <span className="chip">{preview.days} {preview.days === 1 ? "day" : "days"} (today and deadline included)</span>
            <span className="chip">{preview.availableHours} hours total</span>
            <span className="chip draft">{status === "saved" ? "Saved ✓" : "Draft: not saved"}</span>
          </div>
          <label>
            Review and edit before saving
            <textarea className="plan-text" value={draft} disabled={busy || status === "saved"} onChange={(e) => setDraft(e.target.value)} />
          </label>
          <small className="muted">{draft.length.toLocaleString()} / 50,000 characters</small>
          <div className="actions">
            <button type="button" disabled={busy || status === "saved" || !draft.trim()} onClick={confirm}>
              {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : "Save this plan"}
            </button>
            <button type="button" className="secondary" disabled={busy} onClick={() => selectGoal(goalId)}>
              {status === "saved" ? "Start another" : "Discard preview"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
