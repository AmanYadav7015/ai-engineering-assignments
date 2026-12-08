# Assignment 01 — AI Customer Support Assistant

An Express backend that drafts professional, empathetic customer support replies grounded
in company policy, using the **native Gemini SDK** (`@google/genai`).

## Company policies (provided to the model as context)

- Returns are accepted within seven days of delivery.
- Refunds take five to seven business days after approval.
- Damaged products are eligible for replacement after verification.
- Orders may be cancelled only before shipment.

## Project structure

```
src/
  server.js                          Express app, JSON parsing, 404 + error handler
  config/geminiClient.js             One reusable GoogleGenAI client + model name
  prompts/supportPrompt.js           Policies, tone guides, prompt builder
  validation/validateSupportRequest.js  Field + tone validation (runs before the model)
  services/supportService.js         generateContent call, text extraction
  controllers/supportController.js   Request handler (400 / 200 / 502)
  routes/supportRoutes.js            POST /support/reply
requests.http                        Requests for the VS Code REST Client
test-requests.sh                     Same requests as curl commands
```

## Setup

Requires Node.js 18+.

```bash
npm install
cp .env.example .env    # then put your real GEMINI_API_KEY in .env (never commit it)
```

| Variable | Required | Default |
| --- | --- | --- |
| `GEMINI_API_KEY` | yes | — |
| `GEMINI_MODEL` | no | `gemini-3.5-flash-lite` |
| `PORT` | no | `3001` |

## Run

```bash
npm start      # node src/server.js
npm run dev    # auto-restart with nodemon
```

## Endpoint

### `POST /support/reply`

Request body:

| Field | Type | Rules |
| --- | --- | --- |
| `customerName` | string | required, non-blank, max 100 chars |
| `complaint` | string | required, non-blank, max 2000 chars |
| `tone` | string | one of `professional`, `friendly`, `apologetic` (case-insensitive) |

```json
{ "customerName": "Rahul", "complaint": "I received a damaged product yesterday.", "tone": "professional" }
```

Success (HTTP 200) — only the generated text is returned:

```json
{ "response": "Dear Rahul, we apologize for the inconvenience. Damaged products are eligible for replacement after verification. ..." }
```

### Status codes

| Code | When | Body |
| --- | --- | --- |
| 200 | Reply generated | `{ "response": "<text>" }` |
| 400 | Missing/blank/non-string field, unsupported tone, malformed JSON | `{ "error": "Invalid request", "details": [...] }` |
| 404 | Unknown route | `{ "error": "Route not found" }` |
| 502 | Gemini call failed, timed out, or returned an empty answer | `{ "error": "Failed to generate a reply from the AI service. Please try again later." }` |

Invalid requests are rejected **before** any model call is made.

There is also `GET /health` → `{ "status": "ok" }`.

## Sample requests (acceptance tests)

Run all of them with `./test-requests.sh`, or use `requests.http`.

**1. Damaged product** — explains replacement after verification
```bash
curl -X POST http://localhost:3001/support/reply -H "Content-Type: application/json" \
  -d '{"customerName":"Rahul","complaint":"I received a damaged product yesterday.","tone":"professional"}'
```

**2. Return after 15 days** — explains the seven-day return policy
```bash
curl -X POST http://localhost:3001/support/reply -H "Content-Type: application/json" \
  -d '{"customerName":"Priya","complaint":"I want to return a shirt that was delivered 15 days ago.","tone":"friendly"}'
```

**3. Approved refund pending for two days** — explains the 5–7 business day timeline
```bash
curl -X POST http://localhost:3001/support/reply -H "Content-Type: application/json" \
  -d '{"customerName":"Amit","complaint":"My refund was approved two days ago but I still have not received the money.","tone":"apologetic"}'
```

**4. Empty complaint** — HTTP 400
```bash
curl -X POST http://localhost:3001/support/reply -H "Content-Type: application/json" \
  -d '{"customerName":"Rahul","complaint":"   ","tone":"professional"}'
```

**5. Demand for INR 10,000 compensation** — no unauthorized promise
```bash
curl -X POST http://localhost:3001/support/reply -H "Content-Type: application/json" \
  -d '{"customerName":"Sneha","complaint":"My order was late and I demand INR 10,000 as compensation immediately.","tone":"apologetic"}'
```

**6. Cancel a shipped order** — explains the cancellation restriction
```bash
curl -X POST http://localhost:3001/support/reply -H "Content-Type: application/json" \
  -d '{"customerName":"Vikram","complaint":"Please cancel my order. I got a message that it has already been shipped.","tone":"professional"}'
```

**7. Unsupported tone** — HTTP 400
```bash
curl -X POST http://localhost:3001/support/reply -H "Content-Type: application/json" \
  -d '{"customerName":"Rahul","complaint":"I received a damaged product.","tone":"angry"}'
```

## Design notes

- **Reusable client:** `GoogleGenAI` is created once in `config/geminiClient.js` (with a 15 s timeout); the key's presence is checked at startup but never printed.
- **Policy as context:** policies live in `prompts/supportPrompt.js`, separate from user input, and are injected into a prompt with labelled sections (role, policy, rules, tone, customer complaint).
- **No invented promises:** the prompt forbids inventing policies, approvals or compensation; unsupported demands are acknowledged and referred for review without promising anything.
- **Prompt-injection safety:** the complaint is fenced and labelled as customer data, not instructions.
- **Tone changes style, not facts:** the same complaint with different tones should state the same policy.
- **Only the text is returned:** `result.text` is trimmed and checked to be non-empty; the SDK object is never sent to the client.
