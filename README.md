# AI Engineering — Assignments (L&D AI Engineering 2028-A)

My solutions to the weekly assignments from the L&D AI Engineering course. Work is organized week by week.

| Week | Topics | Assignments |
| --- | --- | --- |
| [Week 1](week-1/) | Gemini SDK, LangChain, Tavily, custom tools, AI agents | 6 |

## Week 1

| # | Assignment | Primary concept | Endpoint | Port |
| --- | --- | --- | --- | --- |
| 01 | [AI Customer Support Assistant](week-1/01-customer-support/) | Gemini SDK | `POST /support/reply` | 3001 |
| 02 | [AI Interview Feedback System](week-1/02-interview-evaluator/) | LangChain | `POST /interview/evaluate` | 3002 |
| 03 | [AI Career Research Assistant](week-1/03-career-research/) | Tavily search agent | `POST /career/analyze` | 3003 |
| 04 | [AI University Helpdesk Agent](week-1/04-university-helpdesk/) | Custom tool | `POST /helpdesk/chat` | 3004 |
| 05 | [AI Smart Expense Assistant](week-1/05-expense-assistant/) | Multiple custom tools | `POST /expenses/chat` | 3005 |
| 06 | [AI Shopping Advisor](week-1/06-shopping-advisor/) | Internal + external tools | `POST /shopping/chat` | 3006 |

## Running an assignment

Each assignment is a standalone Node.js (ESM) + Express project:

```bash
cd week-1/01-customer-support
npm install
cp .env.example .env   # add your GEMINI_API_KEY (and TAVILY_API_KEY where needed)
npm run dev            # or: npm start
```

See each assignment's README for endpoint docs and sample requests.

## Conventions

- API keys are kept in `.env` (git-ignored); every project ships a `.env.example`.
- Invalid input → HTTP 400, upstream AI failure or empty answer → HTTP 502, success → HTTP 200 `{ "response": "..." }`.
- Agents log tool executions to the terminal and return only the final AI message text.
