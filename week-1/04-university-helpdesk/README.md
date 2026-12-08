# Assignment 04 — AI University Helpdesk Agent

An Express API backed by a LangChain agent (Gemini via `@langchain/google`) that answers
university questions **only** from internal data, through one custom tool:
`get_university_information`. No Tavily / web search is used.

## How it works

```
Client -> POST /helpdesk/chat -> validate prompt -> LangChain agent (Gemini)
                                                     |  decides to call
                                                     v
                                     get_university_information({ topic })
                                                     |  plain JS lookup in src/data
                                                     v
                                  final AI message text -> { "response": "..." }
```

- **Lookup function** (`getUniversityInformation`) — plain JavaScript; normalizes case and
  extra spaces, maps a few aliases (`exams` -> `examination`, `fee` -> `fees` ...), returns
  `{ found: true, topic, information }` or `{ found: false, message, availableTopics }`.
- **Custom tool** — wrapped with LangChain's `tool()` helper, a clear name/description and a
  Zod schema (`z.object({ topic: z.string().min(1).describe(...) })`).
- **Agent** — `createAgent` with the Gemini model and the tool; the model picks the tool
  automatically and calls it once per topic (multi-topic questions -> multiple calls).
- **System prompt** lists only topic *names* (never the policy text), so facts must come from the tool.
  It forbids inventing policies/consequences/guarantees and requires an "information not
  available" answer when the tool returns `found: false`.
- **Logging** — every real tool execution is printed in the terminal (`[tool] ...`), plus the
  tool calls the model requested (`[agent] ...`). Clients only ever get the final answer text.

## Project structure

```
src/
  server.js                      Express app, routes, JSON/404 error handling
  config/llm.js                  ChatGoogle (Gemini) client from env vars
  data/universityInformation.js  Fictional starter data (kept separate from prompts)
  tools/universityInfoTool.js    Lookup function + LangChain tool (Zod schema)
  tools/testTool.js              Direct test of lookup + tool (no AI, no key needed)
  prompts/systemPrompt.js        Agent instructions
  agent/helpdeskAgent.js         createAgent + final-text extraction + terminal logs
  controllers/helpdeskController.js  Validation, agent call, 400/502 handling
  routes/helpdeskRoutes.js       POST /helpdesk/chat
  utils/validation.js            Request body validation
  utils/extractFinalText.js      Pulls plain text out of the final AI message
requests.http                    REST Client requests (VS Code)
test-requests.sh                 Same requests via curl
```

## Setup

Requires Node.js 20+.

```bash
npm install
cp .env.example .env     # then put your real GEMINI_API_KEY in .env
```

| Variable | Required | Default |
| --- | --- | --- |
| `GEMINI_API_KEY` | yes | — |
| `GEMINI_MODEL` | no | `gemini-3.5-flash-lite` |
| `PORT` | no | `3004` |

No Tavily key is needed.

## Run

```bash
npm start          # node src/server.js
npm run dev        # nodemon, restarts on changes
npm run test:tool  # test the lookup + tool directly (no API key required)
```

## Endpoint

### `POST /helpdesk/chat`

Request body:

```json
{ "prompt": "What happens if my attendance is 70%?" }
```

`prompt` — required, non-empty string, max 1000 characters.

Success (200):

```json
{ "response": "The university requires a minimum attendance of 75%. Your attendance of 70% is below this requirement. Please contact academic administration for guidance." }
```

### Status / error codes

| Code | When | Body |
| --- | --- | --- |
| 200 | Answer generated | `{ "response": "<non-empty string>" }` |
| 400 | Missing / non-string / empty / too long `prompt`, non-object body, malformed JSON | `{ "error": "..." }` |
| 404 | Unknown route | `{ "error": "Route not found" }` |
| 502 | Gemini/agent call failed or returned an empty answer | `{ "error": "AI service failed" }` or `{ "error": "AI service returned an empty response" }` |

Validation happens before the model is called, so 400 responses never consume API quota.

`GET /health` returns `{ "status": "ok" }`.

## Sample requests (acceptance tests)

Exact AI wording varies; the facts should match.

```bash
# 1. Library at 9 PM -> yes, the library is open 8 AM-10 PM
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Can I enter the library at 9 PM?"}'

# 2. Fees -> December 5
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" \
  -d '{"prompt":"When must I pay fees?"}'

# 3. Attendance -> 70% is below the required 75%
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Is 70% attendance enough?"}'

# 4. Two topics -> exams begin December 15, fees due December 5 (two tool calls)
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" \
  -d '{"prompt":"When are exams and fees due?"}'

# 5. Missing info -> information not available
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" \
  -d '{"prompt":"What is the hostel Wi-Fi password?"}'

# 6. Scholarship -> eligible to apply, not guaranteed
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Am I guaranteed a scholarship with 9.2 CGPA?"}'

# 7. Validation error -> 400
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" \
  -d '{"prompt":""}'
```

Or run them all: `./test-requests.sh` (or open `requests.http` in VS Code with the REST Client extension).

### Example terminal log

```
[request] When are exams and fees due?
[tool] get_university_information(topic="examination") -> found
[tool] get_university_information(topic="fees") -> found
[agent] requested tool get_university_information with { topic: 'examination' }
[agent] requested tool get_university_information with { topic: 'fees' }
[response] End-term examinations begin on December 15, and the semester fee payment deadline is December 5.
```

## Design notes

- Changing `src/data/universityInformation.js` changes the answers immediately — no prompt
  edits or retraining required.
- Zod validates the *shape* of tool input (e.g. `topic` must be a string); it does not prove a
  policy exists — that is the lookup's `found: false` result.
- The JavaScript variable (`universityInfoTool`) and the LLM-facing tool name
  (`get_university_information`) are intentionally different.
