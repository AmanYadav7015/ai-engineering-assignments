# Week 3 · 02 — Multi-Conversation AI Chat UI

A React (Vite) chat client with **New Chat** and switching between chats while the page is open. Each chat has its own
`crypto.randomUUID()` conversation ID and local transcript. Each request goes to the **Map-backed tutor from
[Assignment 01](../01-memory-tutor/)** with that ID, so the server keeps the histories apart.

| Chat A (remembers JavaScript) | Chat B (new ID, no A history) | Backend 502 |
| --- | --- | --- |
| <img src="evidence/ui-chat-a.jpg" width="300" /> | <img src="evidence/ui-chat-b.jpg" width="300" /> | <img src="evidence/ui-502-error.jpg" width="300" /> |

## Run

```bash
# Terminal 1: the Assignment 01 backend in Map mode
cd ../01-memory-tutor && npm install && cp .env.example .env   # add GEMINI_API_KEY
npm run start:map                                               # http://localhost:8101

# Terminal 2: this UI
npm install
npm run dev                                                     # http://localhost:5181  (/api → 8101)
npm test                                                        # 9 reducer tests
```

## API contract (reused from Assignment 01)
`POST /api/tutor/chat`: request `{ "conversationId": "<UUID>", "prompt": "..." }`, response
`{ "conversationId": "<same UUID>", "response": "..." }`. The client checks that the returned `conversationId` matches.
Bonus: `DELETE /api/tutor/conversations/:id` (204) for **Clear chat**.

## State design (`src/state/chatReducer.js`)

```text
{
  chats:     { [uuid]: { id, title, messages: [{ role, content, status? }] } },   // keyed collection
  order:     [uuid, ...],        // sidebar order, newest first
  activeId:  uuid,               // visible transcript = chats[activeId].messages (derived, not copied)
  pendingId: uuid | null,        // chat waiting for a reply
  errors:    { [uuid]: string }  // errors are per chat
}
```

- **IDs:** the first chat's UUID is created in `useReducer`'s **lazy initializer**, and every other chat's UUID in the
  **New Chat click handler**. A new ID is never generated per request. Every message in a chat reuses that chat's ID.
- **Titles:** the first message, cut to 40 characters (no LLM call).
- **Routing replies:** `send()` captures `const chatId = state.activeId` **before** `await`. `sendSuccess` and
  `sendFailure` update `chats[chatId]`, never "whatever is active now". The UI also **disables switching chats and New
  Chat** while a request is pending, so both protections apply.
- **Failures:** the user's message is marked `failed` ("Not answered: this message was not saved to the
  conversation"), and the error is shown in that chat. No assistant message is created. This matches the server, which
  stores a turn only after success.
- All updates are immutable (spread copies), so React re-renders correctly and old states stay unchanged (tested).
- **Bonus: Clear chat** calls `DELETE /api/tutor/conversations/:id` **and** empties the local transcript. Clearing only
  locally would leave the server Map holding the old history, so the next message would still "remember" it.

## Three different "memories"

| Layer | Where | Lifetime | Who uses it |
| --- | --- | --- | --- |
| UI state | React `useReducer` in this tab | until refresh or tab close | what you **see** |
| Server RAM | `Map` in the Node process (Assignment 01) | until the server restarts | what is **stored** per ID |
| LLM input | the `messages` array of one request | one request | what the model **knows** right now: system + that ID's history + prompt |

The model never sees the React state. It only sees what the server puts into the request for that ID.

## Tests

### Automated (`npm test`): 9 reducer tests
Initial chat · New Chat gets a new ID and a blank transcript · title from the first message · switching restores
transcripts · switching and New Chat blocked while pending · **a reply is appended to the originating chat even if the active
chat changed** · failure adds no assistant message and marks the user message failed · clear affects one chat ·
immutability.

### Browser and network: [`evidence/browser-tests.md`](evidence/browser-tests.md)
Real Gemini, with the backend trace of the IDs that actually arrived:

| Acceptance scenario | Result |
| --- | --- |
| New chat A, send two messages | Same UUID (`13ff54db…`) in both requests; the second request carries 4 messages |
| New chat B | New UUID (`d82ddd64…`), blank transcript |
| B asks about something said only in A | B's request has 2 messages; model: "I don't know what you said in another chat" |
| Switch back to A | A transcript restored; the follow-up uses A's ID (6 messages) and answers in JavaScript |
| Try to switch during loading | Other chats and New Chat are `disabled`; the reply lands in A |
| Backend returns 502 | Error shown, user message marked not answered, no fake reply |
| Refresh page | Chat list resets to one new empty chat; no persistence claimed |

## Limitations
Chats exist only in this tab (no browser or database persistence; see [Assignment 03](../03-persistent-conversation-memory/)).
The server's Map is lost on restart, so after a backend restart an old chat's next message has no history. IDs are not
authentication.
