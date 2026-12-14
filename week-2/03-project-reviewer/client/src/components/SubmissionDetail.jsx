import React, { useEffect, useState } from "react";
import { api } from "../api.js";

function ReviewCard({ review, onApproved }) {
  const [text, setText] = useState(review.draftFeedback); // instructor edits a copy; the AI draft is kept
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const approved = review.status === "approved";

  async function approve() {
    setBusy(true);
    setError("");
    try {
      await api(`/reviews/${review._id}/approve`, "PATCH", { finalFeedback: text });
      await onApproved();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`review ${approved ? "approved" : ""}`}>
      <div className="chips">
        <span className={`chip status-${review.status}`}>{approved ? "Approved: released to student" : "AI draft: not released"}</span>
        <span className="chip">{new Date(review.createdAt).toLocaleString()}</span>
      </div>
      {approved ? (
        <>
          <label>Final feedback (instructor-approved)<pre className="feedback">{review.finalFeedback}</pre></label>
          <details><summary>Show original AI draft</summary><pre className="feedback">{review.draftFeedback}</pre></details>
        </>
      ) : (
        <>
          <label>Edit before approving<textarea value={text} onChange={(e) => setText(e.target.value)} disabled={busy} /></label>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="actions">
            <button onClick={approve} disabled={busy || !text.trim()}>{busy ? "Approving…" : "✓ Approve & release"}</button>
            <button className="secondary" disabled={busy || text === review.draftFeedback} onClick={() => setText(review.draftFeedback)}>Reset to AI draft</button>
          </div>
        </>
      )}
    </div>
  );
}

export default function SubmissionDetail({ id, onChange }) {
  const [sub, setSub] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const [s, r] = await Promise.all([api(`/submissions/${id}`), api(`/submissions/${id}/reviews`)]);
    setSub(s);
    setReviews(r);
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [id]);

  async function generate() {
    setGenerating(true);
    setError("");
    try {
      await api(`/submissions/${id}/reviews`, "POST");
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  }

  if (!sub) return <section className="panel">{error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>}</section>;
  return (
    <div>
      <section className="panel">
        <div className="panel-head"><h2>{sub.projectName}</h2><span className={`chip status-${sub.status}`}>{sub.status}</span></div>
        <p className="muted" style={{ marginTop: 0 }}>Rubric: <strong>{sub.rubricId?.title}</strong></p>
        <ol className="criteria">{sub.rubricId?.criteria.map((c) => <li key={c.name}><strong>{c.name}:</strong> {c.description}</li>)}</ol>
        <h3>Student summary</h3>
        <p>{sub.summary}</p>
        <h3>Code excerpt</h3>
        {sub.codeExcerpt ? <pre className="code">{sub.codeExcerpt}</pre> : <p className="muted">No code excerpt was submitted.</p>}
      </section>
      <section className="panel">
        <div className="panel-head">
          <h2>Reviews</h2>
          <button onClick={generate} disabled={generating}>{generating ? "Drafting with Gemini…" : reviews.length ? "✨ Generate another draft" : "✨ Generate AI draft"}</button>
        </div>
        <p className="hint">The AI only sees the summary and excerpt above. It has not run the code. Drafts are never released until you approve them.</p>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="sublist">
          {reviews.map((r) => <ReviewCard key={r._id} review={r} onApproved={async () => { await load(); await onChange(); }} />)}
          {!reviews.length && <p className="muted">No reviews yet.</p>}
        </div>
      </section>
    </div>
  );
}
