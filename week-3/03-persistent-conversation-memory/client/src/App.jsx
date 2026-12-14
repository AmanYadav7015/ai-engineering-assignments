import React, { useEffect, useReducer, useRef, useState } from "react";
import { chatReducer, initState } from "./state/chatReducer.js";
import { sendPrompt, clearServerHistory, listConversations, getMessages } from "./api.js";

export default function App() {
  // Lazy initializer: one UUID for the first chat, created once, not per render or per request.
  const [state, dispatch] = useReducer(chatReducer, undefined, () => initState(crypto.randomUUID()));
  const [prompt, setPrompt] = useState("");
  const [listError, setListError] = useState("");
  const endRef = useRef(null);

  const active = state.chats[state.activeId];
  const pending = state.pendingId !== null;
  const error = state.errors[state.activeId];

  // Bonus: reopen saved conversations after a refresh.
  useEffect(() => {
    let active = true;
    listConversations()
      .then((conversations) => active && dispatch({ type: "hydrate", conversations }))
      .catch((e) => active && setListError(`Could not load saved chats: ${e.message}`));
    return () => { active = false; };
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
    endRef.current?.scrollIntoView({ block: "end" });
  }, [active.messages.length, state.activeId]);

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
        <div className="brand">CodeBuddy <span>saved chats</span></div>
        <button className="new" disabled={pending} onClick={() => dispatch({ type: "new", id: crypto.randomUUID() })}>+ New Chat</button>
        <nav aria-label="Chats">
          {state.order.map((id) => {
            const c = state.chats[id];
            return (
              <button key={id} className={`chat-item ${id === state.activeId ? "active" : ""}`} disabled={pending && id !== state.activeId} onClick={() => dispatch({ type: "select", id })}>
                <span className="title">{c.title}</span>
                <small>{c.loaded ? `${c.messages.filter((m) => m.role === "user").length} messages` : "saved · click to open"}{state.pendingId === id ? " · waiting…" : ""}</small>
              </button>
            );
          })}
        </nav>
        {listError && <small className="failed-note">{listError}</small>}
        <footer>Saved in MongoDB: chats reopen after a refresh or a server restart. IDs are not logins: anyone with an ID can open it.</footer>
      </aside>
      <main>
        <header>
          <div>
            <h1>{active.title}</h1>
            <code className="cid" title="Sent with every request">conversationId: {active.id}</code>
          </div>
          <button className="ghost" disabled={pending || !active.messages.length} onClick={clearChat}>Clear chat</button>
        </header>
        <section className="messages" aria-live="polite">
          {!active.loaded && !error && <p className="empty">Loading saved messages…</p>}
          {active.loaded && !active.messages.length && <p className="empty">Ask a programming question. This chat has its own ID and history.</p>}
          {active.messages.map((m, i) => (
            <div key={i} className={`msg ${m.role} ${m.status ?? ""}`}>
              <strong>{m.role === "user" ? "You" : "CodeBuddy"}</strong>
              <p>{m.content}</p>
              {m.status === "failed" && <small className="failed-note">Not answered: this message was not saved to the conversation.</small>}
            </div>
          ))}
          {state.pendingId === active.id && <div className="msg assistant typing"><strong>CodeBuddy</strong><p>Thinking…</p></div>}
          <div ref={endRef} />
        </section>
        {error && <p role="alert" className="error">{error}</p>}
        <form onSubmit={send}>
          <textarea
            value={prompt}
            placeholder={pending ? "Waiting for the reply…" : "Type a question (Enter to send, Shift+Enter for a new line)"}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) send(e); }}
            disabled={pending}
          />
          <button disabled={pending || !prompt.trim() || !active.loaded}>{pending ? "Sending…" : "Send"}</button>
        </form>
      </main>
    </div>
  );
}
