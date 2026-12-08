# Assignment 05 — AI Smart Expense Assistant

An Express API backed by a LangChain agent (Gemini via `@langchain/google`) that answers natural-language questions about a month of expenses. **All arithmetic is done by deterministic JavaScript tools** — the model only decides which tools to call and phrases the answer.

## Project structure

```
src/
  server.js                      Express app, JSON/404/error handling
  config/llm.js                  ChatGoogle model from env vars
  data/expenses.js               Starter expenses + monthly budget (INR, in memory)
  services/expenseService.js     Pure calculation functions (filter/reduce)
  services/checkExpenseService.js  Self-check against the reference table
  tools/expenseTools.js          LangChain tool() wrappers with Zod schemas
  prompts/systemPrompt.js        Agent instructions
  agent/expenseAgent.js          createAgent + final-text extraction
  validation/chatValidation.js   Request body validation
  controllers/expenseController.js  POST /expenses/chat handler
  routes/expenseRoutes.js        Router
requests.http                    Sample requests (VS Code REST Client)
```

## Setup

```bash
npm install
cp .env.example .env     # then put your real GEMINI_API_KEY in .env
```

| Variable | Required | Default |
| --- | --- | --- |
| `GEMINI_API_KEY` | yes | — |
| `GEMINI_MODEL` | no | `gemini-3.5-flash-lite` |
| `PORT` | no | `3005` |

## Run

```bash
npm start            # node src/server.js
npm run dev          # nodemon, restarts on changes
npm run check:tools  # verifies the calculation functions (no API key needed)
```

## Tools

| Tool | Input | Output |
| --- | --- | --- |
| `get_total_expenses` | `{}` | `{ total, expenseCount, currency }` |
| `get_category_expenses` | `{ category }` | `{ found: true, total, ... }` or `{ found: false, availableCategories }` |
| `get_expense_breakdown` | `{}` | totals per category (highest first, with %) and `highestCategories` |
| `get_budget_status` | `{ proposedAmount? }` | `{ monthlyBudget, totalSpent, remaining, ... }` plus `proposedPurchase { affordable, remainingAfterPurchase, exceedsBudgetBy }` when an amount is given |
| `add_expense` (bonus) | `{ category, amount }` | adds to the in-memory list, **only** when the request has `"confirmAddExpense": true` |

Every tool call is logged to the terminal, e.g.:

```
[chat] prompt: Can I spend another INR 8,000?
[tool] get_budget_status {"proposedAmount":8000}
```

## Endpoint

### `POST /expenses/chat`

Request body:

| Field | Type | Notes |
| --- | --- | --- |
| `prompt` | string | required, non-empty, max 1000 chars |
| `confirmAddExpense` | boolean | optional; authorizes the bonus `add_expense` tool for this request |

Success (`200`):

```json
{ "response": "Shopping is your highest spending category at INR 5,500. You have spent INR 13,500 of your INR 20,000 budget, leaving INR 6,500." }
```

Only the final AI text is returned — no tool calls, tool results or message history.

### Error codes

| Status | When | Body |
| --- | --- | --- |
| `400` | Body not valid JSON, `prompt` missing / not a string / blank / too long, `confirmAddExpense` not boolean | `{ "error": "..." }` |
| `404` | Unknown route | `{ "error": "Route not found." }` |
| `502` | Gemini/agent call failed, or the final answer was empty | `{ "error": "..." }` |
| `500` | Any other unexpected server error | `{ "error": "Internal server error." }` |

Validation happens **before** the model is called, so a 400 never costs an API call.

## Sample requests (acceptance tests)

```bash
# 1. Total -> INR 13,500
curl -s -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" \
  -d '{"prompt":"How much have I spent?"}'

# 2. Food -> INR 2,200
curl -s -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" \
  -d '{"prompt":"How much did I spend on food?"}'

# 3. Highest category -> Shopping
curl -s -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Which category is highest?"}'

# 4. Remaining budget -> INR 6,500
curl -s -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" \
  -d '{"prompt":"How much budget remains?"}'

# 5. Proposed purchase -> exceeds budget by INR 1,500
curl -s -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Can I spend another INR 8,000?"}'

# 6. Suggestions grounded in the breakdown (shopping, entertainment/food first)
curl -s -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" \
  -d '{"prompt":"How can I reduce expenses?"}'

# 7. Unknown category -> no recorded spending on rent
curl -s -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" \
  -d '{"prompt":"How much did I spend on rent?"}'

# 8. Combined question -> multiple tool calls
curl -s -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Where am I spending the most money and how much budget is left?"}'

# 9. Validation error -> 400
curl -s -i -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" \
  -d '{"prompt":"   "}'

# 10. Bonus: add an expense (authorized)
curl -s -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Add a food expense of INR 300","confirmAddExpense":true}'
```

More requests are in [`requests.http`](requests.http).

## Reference values

| Category | Amount (INR) |
| --- | ---: |
| Food | 2,200 |
| Travel | 1,800 |
| Shopping | 5,500 |
| Entertainment | 2,200 |
| Utilities | 1,800 |
| **Total** | **13,500** |
| **Remaining budget** (of 20,000) | **6,500** |

## Design notes

- **Deterministic maths:** totals, grouping, remaining balance and the "can I afford X" check are all computed with `filter`/`reduce` in `expenseService.js`. `get_budget_status` takes an optional `proposedAmount` so the "exceeds by INR 1,500" figure also comes from code.
- **Unknown categories** return `found: false` plus the list of real categories, so the agent can say "no recorded category" instead of inventing a number.
- **Read-only tools never mutate** the starter array (checked in `check:tools`).
- **Bonus `add_expense`:** validates a positive finite amount and checks `confirmAddExpense === true` in code (passed through the agent run config), so the model cannot add data on its own. Added expenses live in memory and **reset when the server restarts**.
