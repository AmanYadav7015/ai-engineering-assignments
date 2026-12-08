# Assignment 03 — AI Career Research Assistant

A search-enabled agent built with **LangChain `createAgent()`**, **Gemini** (`@langchain/google`) and **Tavily Search** (`@langchain/tavily`). It researches current job requirements for a target role and location, compares them with the student's skills and returns a practical learning roadmap.

## How it works

```
Client -> Express (validate with zod) -> LangChain agent -> Gemini
                                              |  ^
                                    tool call v  | tool result
                                     search_job_market (Tavily)
```

1. The request body is validated **before** any model call (400 on bad input).
2. The agent is told that market claims need search evidence, and must do at least two searches (role + location postings, in-demand skills).
3. Every search is logged in the terminal (`[tool] search_job_market called -> query: ...` plus returned URLs).
4. Only the **final AI message text** is returned — never tool calls or raw tool results.
5. Grounding safeguards applied to the final text:
   - Any URL in the answer that was **not** returned by a search is replaced with `[unverified link removed]`.
   - If no search succeeded (Tavily down, bad key, no results), a disclosure note is appended.
   - If the model forgot to cite sources, the URLs actually retrieved are listed.

## Project structure

```
src/
  server.js                    Express app, JSON error handling
  config/env.js                dotenv + required key check (never logs secrets)
  config/llm.js                ChatGoogle (Gemini) model, created once
  tools/searchTool.js          Tavily search wrapped in a logging tool
  prompts/careerPrompt.js      System instructions + profile -> user message
  agent/careerAgent.js         createAgent() and analyzeCareer()
  validation/careerSchema.js   zod request schema
  controllers/careerController.js  validate -> agent -> 200 / 400 / 502
  routes/careerRoutes.js       POST /career/analyze
  utils/agentOutput.js         final text extraction, source URL checks
requests.http                  9 ready-made test requests
```

## Setup

```bash
cd week-1/03-career-research
npm install
cp .env.example .env    # then put your own keys in .env
```

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | yes | — | Gemini API key |
| `TAVILY_API_KEY` | yes | — | Tavily search API key |
| `GEMINI_MODEL` | no | `gemini-3.5-flash-lite` | Model identifier |
| `PORT` | no | `3003` | Server port |

## Run

```bash
npm run dev     # with nodemon (auto-restart)
npm start       # plain node
```

## Endpoint

### `POST /career/analyze`

Request body:

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `targetRole` | string | yes | non-empty, max 100 chars |
| `currentSkills` | string[] | yes | empty array allowed (= beginner), max 50 items |
| `experienceLevel` | string | yes | e.g. "Fresher", "Junior (1 year)" |
| `location` | string | yes | e.g. "India", "Berlin, Germany" |
| `weeksAvailable` | integer | no (bonus) | 1–24, default 4 — roadmap length adapts |

Example:

```json
{
  "targetRole": "Backend Developer",
  "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
  "experienceLevel": "Fresher",
  "location": "India"
}
```

Success — `200 OK`:

```json
{ "response": "1. Current Market Requirements ... 2. Your Existing Strengths ... 3. Skill Gaps & Priorities ... 4. Learning Roadmap (Week 1-4) ... 5. Project Recommendations ... 6. Sources - https://..." }
```

The response string contains: market requirements from search, existing strengths, skill gaps with priorities, a week-by-week roadmap (4 weeks by default), project recommendations and source URLs actually retrieved by search. Exact wording varies between runs.

### Status codes

| Code | When | Body |
| --- | --- | --- |
| 200 | Agent produced a non-empty answer | `{ "response": "..." }` |
| 400 | Missing/invalid field, wrong types, malformed JSON | `{ "error": "Invalid request body", "details": ["targetRole: targetRole is required and must be a string"] }` |
| 404 | Unknown route | `{ "error": "Route not found" }` |
| 502 | Gemini call failed / timed out, or empty answer | `{ "error": "AI service failed. Please try again later." }` |

Search failure (Tavily error / no results) does **not** crash the request: the tool returns an error to the model, the model is instructed to disclose it, and the server appends a clear note if no search succeeded.

## Sample requests (curl)

```bash
# 1. Backend role, Node.js skills -> backend-specific roadmap
curl -s -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" \
  -d '{"targetRole":"Backend Developer","currentSkills":["JavaScript","Node.js","Express","MongoDB"],"experienceLevel":"Fresher","location":"India"}'

# 2. Frontend role, React skills -> frontend-specific roadmap
curl -s -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" \
  -d '{"targetRole":"Frontend Developer","currentSkills":["HTML","CSS","JavaScript","React"],"experienceLevel":"Fresher","location":"India"}'

# 3. AI Engineer with no AI skills -> beginner-friendly plan
curl -s -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" \
  -d '{"targetRole":"AI Engineer","currentSkills":[],"experienceLevel":"Beginner","location":"India"}'

# 4. Different target location -> location-relevant research
curl -s -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" \
  -d '{"targetRole":"Backend Developer","currentSkills":["Python","Django","PostgreSQL"],"experienceLevel":"Junior (1 year)","location":"Berlin, Germany"}'

# 5. Bonus: 6-week roadmap
curl -s -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" \
  -d '{"targetRole":"Full Stack Developer","currentSkills":["JavaScript","React"],"experienceLevel":"Fresher","location":"Bangalore, India","weeksAvailable":6}'

# 6. Missing target role -> 400
curl -s -i -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" \
  -d '{"currentSkills":["JavaScript"],"experienceLevel":"Fresher","location":"India"}'

# 7. currentSkills contains a non-string -> 400
curl -s -i -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" \
  -d '{"targetRole":"Backend Developer","currentSkills":["Node.js",42],"experienceLevel":"Fresher","location":"India"}'

# 8. Search failure -> disclosure (start the server with an invalid Tavily key)
TAVILY_API_KEY=invalid npm start
# then re-run request 1: the response says search failed and that market claims are not verified
```

All of these (plus a malformed-JSON case) are also in `requests.http`.

## Acceptance tests checklist

| Scenario | How it is handled |
| --- | --- |
| Frontend role, React skills | Profile passed to the agent; prompt requires a role-specific roadmap (request 2) |
| Backend role, Node.js skills | Same, backend searches and roadmap (request 1) |
| AI Engineer, no AI skills | Empty array is valid and is described as "complete beginner"; prompt asks for fundamentals first (request 3) |
| Different target location | Location goes into search queries and the answer (request 4) |
| Search failure | Tool returns an error to the model; server appends a disclosure note (request 8) |
| Missing target role | zod validation -> HTTP 400 before any model call (request 6) |

## Terminal logs (example)

```
[request] Backend Developer | Fresher | India
[tool] search_job_market called -> query: "Backend Developer fresher jobs India Node.js requirements"
[tool] search_job_market returned 5 results:
         - https://...
[agent] message sequence: human -> ai -> tool -> ai -> tool -> ai
```
