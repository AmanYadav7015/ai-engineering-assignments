import React, { useState } from "react";
import { api } from "../api.js";
import { FeedbackText } from "./History.jsx";

// Pull "1. question" lines out of the plain-text set so a question can be picked with one click.
function splitQuestions(text) {
  return text.split("\n").map((l) => l.trim()).filter((l) => /^\d+[.)]\s+/.test(l)).map((l) => l.replace(/^\d+[.)]\s+/, ""));
}

export default function Practice({ profile }) {
  const [count, setCount] = useState(5);
  const [set, setSet] = useState(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [rubric, setRubric] = useState("conceptual");
  const [review, setReview] = useState(null);
  const [pending, setPending] = useState(""); // "" | "generate" | "review"
  const [error, setError] = useState("");

  async function generate() {
    setPending("generate");
    setError("");
    try {
      const s = await api("/practice/generate", "POST", { profileId: profile._id, questionCount: Number(count) });
      setSet(s);
      setQuestion(splitQuestions(s.questionsText)[0] ?? "");
      setReview(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending("");
    }
  }

  async function submitAnswer(e) {
    e.preventDefault();
    setPending("review");
    setError("");
    setReview(null);
    try {
      setReview(await api("/practice/review", "POST", { profileId: profile._id, question, answer, rubric }));
    } catch (err) {
      setError(err.message);
    } finally {
      setPending("");
    }
  }

  const questions = set ? splitQuestions(set.questionsText) : [];
  return (
    <>
      <h1>Practice</h1>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="two">
        <section className="panel">
          <div className="panel-head"><h2>1 · Question set</h2><span className="hint">{profile.experienceLevel} · {profile.topics.join(", ")}</span></div>
          <div className="row">
            <label>Questions (1–10)<input type="number" min="1" max="10" value={count} onChange={(e) => setCount(e.target.value)} /></label>
            <button disabled={!!pending} onClick={generate}>{pending === "generate" ? "Generating…" : "Generate questions"}</button>
          </div>
          {set && (
            <div className="qlist" style={{ marginTop: 14 }}>
              <small className="muted">Saved set · click a question to answer it</small>
              {questions.length
                ? questions.map((q, i) => (
                    <button type="button" key={i} className={`qbtn ${q === question ? "selected" : ""}`} onClick={() => { setQuestion(q); setReview(null); }}>{i + 1}. {q}</button>
                  ))
                : <pre className="questions">{set.questionsText}</pre>}
            </div>
          )}
        </section>
        <section className="panel">
          <h2>2 · Your answer</h2>
          <form onSubmit={submitAnswer}>
            <label>Question<textarea required rows={2} value={question} onChange={(e) => setQuestion(e.target.value)} /></label>
            <label>Answer<textarea required rows={6} value={answer} onChange={(e) => setAnswer(e.target.value)} /></label>
            <label>Rubric
              <select value={rubric} onChange={(e) => setRubric(e.target.value)}>
                <option value="conceptual">Conceptual interview</option>
                <option value="coding">Coding interview</option>
              </select>
            </label>
            <div className="actions"><button disabled={!!pending || !question.trim() || !answer.trim()}>{pending === "review" ? "Evaluating…" : "Get feedback"}</button></div>
          </form>
          {review && <div style={{ marginTop: 14 }}><small className="muted">Saved to history</small><FeedbackText text={review.feedback} /></div>}
        </section>
      </div>
    </>
  );
}
