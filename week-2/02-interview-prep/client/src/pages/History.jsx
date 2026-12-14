import React, { useEffect, useState } from "react";
import { api } from "../api.js";

export function FeedbackText({ text }) {
  const verdict = text.match(/^Verdict:\s*(Correct|Partially|Incorrect)/m)?.[1];
  return (
    <>
      {verdict && <span className={`chip verdict-${verdict}`}>{text.match(/^Verdict:\s*(.+)$/m)[1]} · {text.match(/^Score:\s*(.+)$/m)?.[1] ?? ""}</span>}
      <pre className="feedback">{text}</pre>
    </>
  );
}

export default function History({ profile }) {
  const [reviews, setReviews] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api(`/profiles/${profile._id}/reviews`).then((r) => active && setReviews(r)).catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [profile._id]);

  return (
    <>
      <h1>Feedback history</h1>
      {error && <p role="alert" className="error">{error}</p>}
      {!reviews && !error && <p className="muted">Loading…</p>}
      {reviews && !reviews.length && <p className="muted">No reviews yet for this profile.</p>}
      <div className="cards">
        {reviews?.map((r) => (
          <article key={r._id}>
            <span className="tag">{r.rubric} · {new Date(r.createdAt).toLocaleString()}</span>
            <h2>{r.question}</h2>
            <p className="muted"><strong>Answer:</strong> {r.answer}</p>
            <FeedbackText text={r.feedback} />
          </article>
        ))}
      </div>
    </>
  );
}
