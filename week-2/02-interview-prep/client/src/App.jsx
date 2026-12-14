import React, { useEffect, useState } from "react";
import { api } from "./api.js";
import Profiles from "./pages/Profiles.jsx";
import Practice from "./pages/Practice.jsx";
import History from "./pages/History.jsx";

const PAGES = ["Profiles", "Practice", "History"];

export default function App() {
  const [page, setPage] = useState("Practice");
  const [profiles, setProfiles] = useState([]);
  const [profileId, setProfileId] = useState("");
  const [error, setError] = useState("");

  async function loadProfiles() {
    try {
      const list = await api("/profiles");
      setProfiles(list);
      setProfileId((id) => id || list[0]?._id || "");
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    loadProfiles();
  }, []);

  const profile = profiles.find((p) => p._id === profileId);
  return (
    <div className="layout">
      <aside>
        <div className="brand">InterviewPrep <span>AI</span></div>
        <small>PRACTICE WORKSPACE</small>
        <nav>
          {PAGES.map((p) => (
            <button key={p} className={page === p ? "active" : ""} onClick={() => setPage(p)}>{p}</button>
          ))}
        </nav>
        <footer>Week 2 · Assignment 02</footer>
      </aside>
      <main>
        {error && <p role="alert" className="error">{error} <button className="secondary" onClick={loadProfiles}>Retry</button></p>}
        {page !== "Profiles" && (
          <label className="profile-picker">
            Interview profile
            <select value={profileId} onChange={(e) => setProfileId(e.target.value)}>
              {!profiles.length && <option value="">Create a profile first</option>}
              {profiles.map((p) => (
                <option key={p._id} value={p._id}>{p.role} · {p.experienceLevel} · {p.topics.join(", ")}</option>
              ))}
            </select>
          </label>
        )}
        {page === "Profiles" && <Profiles profiles={profiles} onCreated={async (p) => { await loadProfiles(); setProfileId(p._id); setPage("Practice"); }} />}
        {page === "Practice" && profile && <Practice key={profile._id} profile={profile} />}
        {page === "History" && profile && <History key={profile._id} profile={profile} />}
      </main>
    </div>
  );
}
