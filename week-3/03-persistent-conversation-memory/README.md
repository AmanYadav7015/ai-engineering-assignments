# Week 3 · 03 — Persistent AI Conversation History (MongoDB)

The tutor from [Assignment 01](../01-memory-tutor/), with its in-RAM `Map` replaced by **MongoDB** (Mongoose
`Conversation` + `Message` models). Conversations survive server restarts. Two small read-only endpoints list
conversations and reopen one by ID. **Bonus:** the React chat from [Assignment 02](../02-multi-chat-ui/) now loads that
list, so chats reopen after a browser refresh.

| Reopened after a backend restart + refresh | Conversation list restored from MongoDB |
| --- | --- |
| <img src="evidence/ui-reopened-after-restart.jpg" width="440" /> | <img src="evidence/ui-list-after-refresh.jpg" width="440" /> |

## Run

```bash
docker run -d --name ai-course-mongo -p 27027:27017 mongo:7    # or your own MONGO_URI

cd server
cp .env.example .env      # add GEMINI_API_KEY
npm install
npm start                 # http://localhost:8103
npm test                  # 11 tests: real MongoDB test DB, fake model
MONGO_CONTAINER=ai-course-mongo npm run evidence   # real Gemini → evidence/api-tests.md (also stops/starts the container)

cd ../client              # bonus UI
npm install && npm run dev                          # http://localhost:5183  (/api → 8103)
```

## Data model

| Collection | Fields | Notes |
| --- | --- | --- |
| `conversations` | `_id` (**string** conversation ID), `title` (first prompt, max 100 chars), `createdAt`, `updatedAt` | `_id` is the client's UUID, so no separate lookup. Index on `updatedAt` for the list. |
| `messages` | `_id` (ObjectId), `conversationId` (string), `role` (`user`/`assistant`), `content`, `createdAt`, `updatedAt` | Compound index **`{ conversationId: 1, createdAt: 1, _id: 1 }`** |

`messages.conversationId` refers to `conversations._id` **by value only**. MongoDB does not enforce it like a SQL foreign
key; the application writes both.

## API

| Method & path | Response | Model call? |
| --- | --- | --- |
| `POST /api/tutor/chat` `{ conversationId, prompt }` | `{ conversationId, response }`, the **same contract** as Assignment 01 | yes |
| `GET /api/conversations` | `[{ "id", "title", "updatedAt" }]`, latest activity first | no |
| `GET /api/conversations/:id/messages` | `{ "conversationId", "messages": [{ "role", "content" }] }`, oldest first; **404** if unknown | no |
| `DELETE /api/tutor/conversations/:id` | 204, deletes the messages and the metadata | no |

| Status | When |
| --- | --- |
| 400 | ID not 1–100 letters, digits, `-` or `_`; empty or too-long prompt; malformed JSON |
| 404 | unknown conversation on `GET …/messages` |
| 502 | Gemini failed or returned empty text, so **nothing is written** |
| 500 | MongoDB failed (read or write): "Database error. Your message was not saved." Never a false success. |

## How history is retrieved and turned into model messages

```text
POST /api/tutor/chat { conversationId: "a1f3…", prompt }
 1. validate                                                    → 400
 2. history = await Message.find({ conversationId }, { role: 1, content: 1, _id: 0 })
               .sort({ createdAt: 1, _id: 1 }).lean()          → DB error = 500, before any model call
             .map(({ role, content }) => ({ role, content }))   // plain objects, only what the model needs
 3. messages = [ system prompt, ...history, { role: "user", content: prompt } ]   // prompt exactly once
 4. reply = await invokeText(messages)                          → 502, nothing written
 5. await Conversation.updateOne({ _id }, { $setOnInsert: { title, createdAt }, $set: { updatedAt } }, { upsert: true })
 6. await Message.insertMany([user, assistant], { ordered: true })
 7. 200 { conversationId, response }                            // only after both writes were awaited
```

- **Only matching history** is read (filtered by `conversationId`, served by the compound index), so a different ID never
  sees another conversation's messages.
- **Order:** `createdAt` then `_id`. Both messages of a turn can share a millisecond, so `_id` (ObjectIds created in
  order) breaks the tie deterministically. Tested by inserting four messages with an identical `createdAt` out of order.
- **Upsert:** the first successful turn creates the metadata. `$setOnInsert` sets the title only on insert, so later
  turns keep the original title and just move `updatedAt`.
- **Not atomic:** if step 6 fails after step 5, the conversation exists with fewer messages than expected and the user
  gets a 500. The next turn simply continues from what was saved. A transaction (MongoDB replica set) or writing
  messages first would tighten this. A provider error happens **before** any write, so it never leaves partial data.
- Saving data is not the same as memory: the model remembers only because step 2 puts the stored messages back into
  the request.

## Evidence

### Live run: [`evidence/api-tests.md`](evidence/api-tests.md) (real Gemini, MongoDB 7)

| Acceptance scenario | Result |
| --- | --- |
| Fresh ID, successful first turn | 200; **1 conversation, 2 messages** |
| Second turn with the same ID | 200; same conversation (title kept), **4 messages**; the model gets 4 messages and answers with a JavaScript closure example |
| Restart backend and reuse the ID | New app + store after disconnecting: the model gets 6 messages from MongoDB and answers "your preferred programming language is **JavaScript**" plus a simpler example |
| Send a different ID | 2 messages to the model: "You haven't mentioned which programming language you prefer" |
| List conversations | B, then A (latest activity first), with first-prompt titles |
| Read existing / unknown | Ordered `role`/`content` list / **404** |
| Provider failure (invalid key) | **502**; counts 2 conversations / 8 messages before and after |
| Database unavailable (`docker stop`) | **500** "Database error. Your message was not saved." on chat and on the list; counts unchanged after restart |

The file ends with the synthetic `conversations` and `messages` documents and the index list. The bonus UI run
(real process restart + browser refresh) is in [`evidence/browser-tests.md`](evidence/browser-tests.md).

### Automated (`npm test`): 11 passing
1 + 2 documents on the first turn, title ≤ 100 chars · second turn keeps title and `createdAt` and moves `updatedAt`, 4
documents, history in order · restart with a new app reads MongoDB · different-ID isolation · list shape and order with
no model call · messages endpoint order, 404, 400 · `_id` tie-breaker · 502 writes nothing (new and existing chats) ·
validation 400 with no writes · **DB disconnected → 500 with no model call** · DELETE 204 then 404.
The old Map-only tests remain in Assignment 01, which is unchanged.

### Bonus client (`client/`, 11 reducer tests)
On load, `GET /api/conversations` fills the sidebar (saved chats show "saved · click to open"). Opening one calls
`GET /api/conversations/:id/messages` once and then continues with the same ID. Sending is disabled until that chat's messages have loaded.

## Remaining limitations
- **No authorization:** conversation IDs partition data but do not prove ownership. Anyone who knows an ID can list,
  read, continue or delete it, and `GET /api/conversations` lists everyone's chats. A real app needs users and an
  owner field checked on every query.
- **Concurrent turns** on the same ID both read the same history, and their writes interleave by completion time.
- **Unbounded history:** every stored message is sent on every turn, so token cost grows and the context window will
  eventually overflow. Windowing and summarization are future topics.
- **Not atomic** across the metadata upsert and the message insert (see above).
- Local, single-user classroom app with synthetic data only.
