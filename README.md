# AI Engineering — Assignments (L&D AI Engineering 2028-A)

My solutions to the weekly assignments from the L&D AI Engineering course. Work is organized week by week.

| Week | Topics | Assignments |
| --- | --- | --- |
| [Week 1](week-1/) | Gemini SDK, LangChain, Tavily, custom tools, AI agents | 6 |
| [Week 2](#week-2) | Full-stack AI (MERN), dynamic prompts, MongoDB persistence, AI workflows | 3 |
| [Week 3](#week-3) | Stateless LLMs, conversation IDs, in-memory history, React chat state, persistent MongoDB memory | 3 |

## Week 1

| # | Assignment | Primary concept | Endpoint | Port |
| --- | --- | --- | --- | --- |
| 01 | [AI Customer Support Assistant](week-1/01-customer-support/) | Gemini SDK | `POST /support/reply` | 3001 |
| 02 | [AI Interview Feedback System](week-1/02-interview-evaluator/) | LangChain | `POST /interview/evaluate` | 3002 |
| 03 | [AI Career Research Assistant](week-1/03-career-research/) | Tavily search agent | `POST /career/analyze` | 3003 |
| 04 | [AI University Helpdesk Agent](week-1/04-university-helpdesk/) | Custom tool | `POST /helpdesk/chat` | 3004 |
| 05 | [AI Smart Expense Assistant](week-1/05-expense-assistant/) | Multiple custom tools | `POST /expenses/chat` | 3005 |
| 06 | [AI Shopping Advisor](week-1/06-shopping-advisor/) | Internal + external tools | `POST /shopping/chat` | 3006 |

## Week 2

React + Vite, Express 5, Mongoose and LangChain Gemini. Each folder has a `server/` and a `client/`.

| # | Assignment | Primary concept | Ports (API / UI) | Tests |
| --- | --- | --- | --- | --- |
| 01 | [Personalized AI Study Plan Generator](week-2/01-study-plan-generator/) (StudyPilot extension) | Preview → confirm, deterministic date rules, stale-preview 409 | 8001 / 5173 | 16 |
| 02 | [AI Interview Preparation Workspace](week-2/02-interview-prep/) | Two system prompts, saved profile as context, injection-safe grading | 8002 / 5174 | 9 |
| 03 | [AI Project Submission Review Dashboard](week-2/03-project-reviewer/) | Rubric-grounded drafts, explicit human approval, atomic 409 | 8003 / 5175 | 11 |

## Week 3

Progressive milestones, each in its own folder and commit.

| # | Assignment | Primary concept | Ports | Tests |
| --- | --- | --- | --- | --- |
| 01 | [Memory-Enabled Coding Tutor](week-3/01-memory-tutor/) | Stateless → shared array → `Map` per conversation (`MEMORY_MODE`) | API 8101 | 16 |
| 02 | [Multi-Conversation AI Chat UI](week-3/02-multi-chat-ui/) | UUID per chat, reducer state, replies routed to the originating chat | UI 5181 → 8101 | 9 |
| 03 | [Persistent AI Conversation History](week-3/03-persistent-conversation-memory/) | MongoDB `Conversation`/`Message`, upsert, ordered history, list/read APIs (+ bonus UI) | API 8103 / UI 5183 | 11 + 11 |

Every Week 2 and 3 project has request/response or trace evidence from **real Gemini** in its `evidence/` folder,
plus screenshots for the UIs. Automated tests use a fake model, so `npm test` needs no API key.
MongoDB for Weeks 2–3: `docker run -d --name ai-course-mongo -p 27027:27017 mongo:7` (or any `MONGO_URI`).

## Running an assignment

Each Week 1 assignment is a standalone Node.js (ESM) + Express project (Weeks 2–3: see each folder's README):

```bash
cd week-1/01-customer-support
npm install
cp .env.example .env   # add your GEMINI_API_KEY (and TAVILY_API_KEY where needed)
npm run dev            # or: npm start
```

See each assignment's README for endpoint docs and sample requests.

## Conventions

- API keys are kept in `.env` (git-ignored); every project ships a `.env.example`.
- Invalid input → HTTP 400, missing record → 404, conflicting state → 409, upstream AI failure or empty answer → HTTP 502, database failure → 500.
- Untrusted text (student answers, submissions, goal data) is passed to the model as tagged data, never as system instructions.
- Agents log tool executions to the terminal and return only the final AI message text.
