import React, { useEffect, useReducer, useRef, useState } from "react";
import { chatReducer, initState } from "./state/chatReducer.js";
import { sendPrompt, clearServerHistory, listConversations, getMessages } from "./api.js";
import Panda from "./components/Panda.jsx";
import RichText from "./components/RichText.jsx";

export default function App() {
  // Lazy initializer: one UUID for the first chat, created once, not per render or per request.
  const [state, dispatch] = useReducer(chatReducer, undefined, () => initState(crypto.randomUUID()));
  const [prompt, setPrompt] = useState("");
  const [cheer, setCheer] = useState(false); // panda celebrates a fresh reply
  const [listError, setListError] = useState("");
  const endRef = useRef(null);

  const active = state.chats[state.activeId];
  const pending = state.pendingId !== null;
  const error = state.errors[state.activeId];
  const mood = pending ? "thinking" : error ? "sad" : cheer ? "happy" : prompt.trim() ? "listening" : "idle";

  // Bonus: reopen saved conversations after a refresh.
  useEffect(() => {
    let alive = true;
    listConversations()
      .then((conversations) => alive && dispatch({ type: "hydrate", conversations }))
      .catch((e) => alive && setListError(`Could not load saved chats: ${e.message}`));
    return () => { alive = false; };
  }, []);

  // Fetch a saved chat's transcript the first time it is opened.
  useEffect(() => {
    if (active.loaded) return;
    let cancelled = false;
    const chatId = active.id;
    getMessages(chatId)
      .then((messages) => !cancelled && dispatch({ type: "loaded", chatId, messages }))
      .catch((e) => !cancelled && dispatch({ type: "loadFailed", chatId, error: e.message }));
    return () => { cancelled = true; };
  }, [active.id, active.loaded]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [active.messages.length, state.activeId, pending]);

  useEffect(() => {
    if (!cheer) return;
    const t = setTimeout(() => setCheer(false), 2600);
    return () => clearTimeout(t);
  }, [cheer]);

  async function send(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || pending || !active.loaded) return;
    const chatId = state.activeId; // captured before the await: the reply always goes to this chat
    setPrompt("");
    dispatch({ type: "sendStart", chatId, text });
    try {
      const response = await sendPrompt(chatId, text);
      dispatch({ type: "sendSuccess", chatId, response });
      setCheer(true);
    } catch (err) {
      dispatch({ type: "sendFailure", chatId, error: err.message });
    }
  }

  async function clearChat() {
    // Bonus: clears the local transcript AND the server's Map entry for this ID.
    try {
      await clearServerHistory(state.activeId);
      dispatch({ type: "clear", chatId: state.activeId });
    } catch (err) {
      dispatch({ type: "sendFailure", chatId: state.activeId, error: err.message });
    }
  }

  return (
    <div className="app">
      <aside>
        <div className="brand"><span className="logo">🐼</span>CodeBuddy <em className="badge">saved</em></div>
        <button className="new" disabled={pending} onClick={() => dispatch({ type: "new", id: crypto.randomUUID() })}>
          <span>＋</span> New chat
        </button>
        <p className="section-label">Conversations</p>
        <nav aria-label="Chats">
          {state.order.map((id) => {
            const c = state.chats[id];
            const count = c.messages.filter((m) => m.role === "user").length;
            return (
              <button key={id} className={`chat-item ${id === state.activeId ? "active" : ""}`} disabled={pending && id !== state.activeId} onClick={() => dispatch({ type: "select", id })}>
                <span className="title">{c.title}</span>
                <small>{state.pendingId === id ? "typing…" : c.loaded ? `${count} message${count === 1 ? "" : "s"}` : "saved · tap to open"}</small>
              </button>
            );
          })}
        </nav>
        {listError && <small className="failed-note">{listError}</small>}
        <footer>Saved in MongoDB: chats reopen after a refresh or server restart. IDs are not logins.</footer>
      </aside>

      <main>
        <header>
          <div className="head-text">
            <h1 key={active.id}>{active.title}</h1>
            <code className="cid" title="Sent with every request">id · {active.id}</code>
          </div>
          <button className="ghost" disabled={pending || !active.messages.length} onClick={clearChat}>Clear chat</button>
        </header>

        <section className="messages" aria-live="polite">
          {!active.loaded && !error && <div className="welcome"><div className="typing"><i /><i /><i /></div><p>Loading saved messages…</p></div>}
          {active.loaded && !active.messages.length && (
            <div className="welcome">
              <div className="welcome-icon">✨</div>
              <h2>What shall we learn today?</h2>
              <p>Ask a programming question. Each chat has its own ID and its own memory.</p>
              <div className="suggestions">
                {["Explain closures with a tiny example", "What's the difference between let and const?", "How does a for loop work in Python?"].map((s) => (
                  <button key={s} type="button" className="suggestion" onClick={() => setPrompt(s)}>{s}</button>
                ))}
              </div>
            </div>
          )}
          {active.messages.map((m, i) => (
            <div key={i} className={`row ${m.role}`}>
              {m.role === "assistant" && <div className="avatar">🐼</div>}
              <div className={`msg ${m.role} ${m.status ?? ""}`}>
                {m.role === "assistant" ? <RichText text={m.content} /> : <p>{m.content}</p>}
                {m.status === "failed" && <small className="failed-note">Not answered: this message was not saved to the conversation.</small>}
              </div>
            </div>
          ))}
          {state.pendingId === active.id && (
            <div className="row assistant">
              <div className="avatar">🐼</div>
              <div className="msg assistant typing" aria-label="CodeBuddy is typing"><i /><i /><i /></div>
            </div>
          )}
          <div ref={endRef} />
        </section>

        {error && <p role="alert" className="error">{error}</p>}
        <form onSubmit={send} className="composer">
          <textarea
            value={prompt}
            placeholder={pending ? "Waiting for the reply…" : "Ask CodeBuddy…  (Enter to send · Shift+Enter for a new line)"}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) send(e); }}
            disabled={pending}
            rows={1}
          />
          <button className="send" disabled={pending || !prompt.trim() || !active.loaded} aria-label="Send">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12l15-7-5 15-2.5-6.5L4 12z" fill="currentColor" /></svg>
          </button>
        </form>
      </main>
      <Panda mood={mood} />
    </div>
  );
}
