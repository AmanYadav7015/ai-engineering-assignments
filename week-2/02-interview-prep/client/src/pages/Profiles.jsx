import React, { useState } from "react";
import { api } from "../api.js";

const empty = { role: "", experienceLevel: "Intermediate", topics: "" };

export default function Profiles({ profiles, onCreated }) {
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const topics = form.topics.split(",").map((t) => t.trim()).filter(Boolean);
      const created = await api("/profiles", "POST", { ...form, topics });
      setForm(empty);
      await onCreated(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Interview profiles</h1>
      <section className="panel">
        <h2>New profile</h2>
        <form onSubmit={submit}>
          <div className="formgrid">
            <label>Target role<input required value={form.role} onChange={(e) => set("role", e.target.value)} placeholder="Frontend Developer" /></label>
            <label>Experience level
              <select value={form.experienceLevel} onChange={(e) => set("experienceLevel", e.target.value)}>
                {["Beginner", "Intermediate", "Advanced"].map((l) => <option key={l}>{l}</option>)}
              </select>
            </label>
            <label>Topics (comma separated)<input required value={form.topics} onChange={(e) => set("topics", e.target.value)} placeholder="JavaScript, React, browser APIs" /></label>
          </div>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="actions"><button disabled={busy}>{busy ? "Saving…" : "Create profile"}</button></div>
        </form>
      </section>
      <div className="cards">
        {profiles.map((p) => (
          <article key={p._id}>
            <span className="tag">{p.experienceLevel}</span>
            <h2>{p.role}</h2>
            <p className="muted">{p.topics.join(" · ")}</p>
          </article>
        ))}
      </div>
      {!profiles.length && <p className="muted">No profiles yet.</p>}
    </>
  );
}
