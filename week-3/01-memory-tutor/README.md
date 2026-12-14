# Week 3 · 01 — Memory-Enabled Coding Tutor

An Express + LangChain Gemini tutor that shows **why the application must manage conversation history**. LLMs are
stateless: the model only knows what is in the current request. This project builds memory in three milestones, and
all three stay runnable with `MEMORY_MODE`:

| Milestone | `MEMORY_MODE` | File | What the model receives |
| --- | --- | --- | --- |
| 1. Stateless | `stateless` | `src/memory/statelessStore.js` | system + current prompt only, so follow-ups fail |
| 2. One shared array | `array` | `src/memory/arrayStore.js` | system + **everyone's** messages + prompt, so chats leak into each other |
| 3. Map per conversation (final) | `map` (default) | `src/memory/mapStore.js` | system + **this conversation's** messages + prompt |

## Run

```bash
npm install
cp .env.example .env        # add GEMINI_API_KEY
npm run start:stateless     # or start:array / start:map  (TRACE=1 prints what the model receives)
npm test                    # 16 tests, fake model
npm run evidence            # real Gemini, all three milestones → evidence/memory-traces.md
```

Port **8101**. The React UI from [Assignment 02](../02-multi-chat-ui/) uses this server in `map` mode.

## API

### `POST /api/tutor/chat`
```json
{ "conversationId": "chat-1", "prompt": "I am a beginner learning closures. Explain with a small example." }
```
**200** `{ "conversationId": "chat-1", "response": "..." }`

### `DELETE /api/tutor/conversations/:id`
**204** Clears that conversation's in-memory history (also 204 for an unknown ID). Reusing the ID starts empty.

| Status | When |
| --- | --- |
| 400 | `conversationId` missing or not 1–100 letters, digits, `-` or `_`; prompt empty, not a string or over 4000 characters; malformed JSON |
| 502 | Gemini failed or returned empty text, so history is **not** changed |

## How a request is assembled

```text
controller: validate id + prompt
  └─ tutor.service.askTutor(store, id, prompt)
       history  = store.getHistory(id)                       // copy of earlier turns, oldest first
       messages = [ system prompt, ...history, { role: "user", content: prompt } ]   // prompt appears ONCE
       reply    = invokeText(messages)                       // throws → 502, nothing stored
       store.appendTurn(id, prompt, reply)                   // user + assistant saved only after success
```

- The **system prompt** is separate (`src/prompts/tutorPrompt.js`) and is never stored in history.
- The current prompt is **not** added to the store before the call. Otherwise it would appear twice in the model
  input, and a failed call would leave a dangling user message.
- **Map operations:** `get` returns the conversation's array (an unseen ID → `undefined` → treated as `[]`), `set` creates
  it on the first successful turn, `has` checks before `set`, and `delete` clears one conversation.
- `TRACE=1` prints a **sanitized** trace (role + 70-character preview, system prompt abbreviated). It never logs keys or full chats.

## Evidence: [`evidence/memory-traces.md`](evidence/memory-traces.md) (real Gemini)

| Scenario | What the trace shows | Model answer |
| --- | --- | --- |
| Stateless, then ask "which language?" | 2 messages, no history | "I don't know which programming language you prefer…" |
| Shared array: A says JavaScript, B says Python, A asks | A's request contains **B's** Python message | "You prefer **Python**", which is wrong for chat A |
| Map: chat A asks | 4 messages, only A's | "You prefer JavaScript" |
| Map: chat B asks | 4 messages, only B's | "You prefer Python" |
| "Simplify the previous example" | previous assistant answer (closure example) is message 6 | simpler closure example |
| DELETE chat-A then ask | 204, A's request has 2 messages | "I don't know…" |
| Chat B after clearing A | B's 6 messages still sent | "your preferred language is Python" |
| Model failure (invalid key) | 502 | B history length 6 before and 6 after |
| Restart (new store) | 2 messages | "You haven't mentioned…" |
| Empty prompt / `bad id!` | 400 / 400, no model call | none |

### Automated tests (`npm test`): 16 passing
- `tests/memory.test.js` (bonus, Node's test runner, no dependencies): unseen ID, order per ID, returned copies,
  clearing one ID, restart, the array leak, stateless, unknown mode.
- `tests/api.test.js`: a fake model records the exact `messages` array. It checks roles (`system,user,assistant,user`),
  that the prompt appears once, A/B isolation, that "previous example" includes the last assistant reply, clear → 204,
  restart, 7 invalid inputs → 400 with 0 model calls, and that history is unchanged after a 502.

## Limitations (why this is not production memory)
- **RAM lifetime:** the Map lives in the Node process, so a restart, crash or deploy loses every conversation (see
  [Assignment 03](../03-persistent-conversation-memory/) for MongoDB).
- **IDs are not authentication:** anyone who knows or guesses `chat-1` can read and continue that conversation. IDs
  partition data; they do not prove ownership.
- **Concurrent turns:** two requests for the same ID at once both read the same history, and their turns are appended
  in completion order. This is fine for a single-user classroom app; a real app would serialize turns per ID.
- **Unbounded growth:** every turn is sent again on every request, so cost and latency grow and the model's context
  window will eventually overflow. Windowing and summaries are future topics.
