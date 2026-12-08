# 06 - AI Shopping Advisor and Market Comparison Agent

An Express API backed by a LangChain agent (Gemini) that answers shopping questions using a fictional
internal catalogue (prices in INR) and, only when market research or a comparison is requested, Tavily web search.

## How it works

```
Client -> POST /shopping/chat -> validate prompt (400) -> LangChain agent (Gemini)
                                                         |-- search_product   (store lookup by name)
                                                         |-- filter_products  (category / inclusive maxPrice / minRamGB)
                                                         |-- check_stock      (availability)
                                                         |-- calculate_bundle (bonus: combined price vs budget)
                                                         '-- tavily_search    (external prices / specs)
                                     <- {"response": "<final AI text>"}  (502 on failure / empty answer)
```

- Filtering, stock checks and bundle totals are plain JavaScript (`src/services/catalog.js`); the LLM only chooses tools and explains.
- `maxPrice` is inclusive. RAM strings like `"16GB"` are parsed to numbers; accessories have no RAM, so they never satisfy a RAM filter.
- `filter_products` returns out-of-stock items with `stock: 0` / `inStock: false` so the agent can disclose them; the system prompt forbids recommending them as purchasable.
- The system prompt states which source backs which claim: store facts from store tools, external prices from Tavily with real source URLs, and approximate (not like-for-like) wording when model configurations are unknown.
- Web results are labelled as untrusted data before the model reads them, and the prompt tells the model to ignore any instructions inside them.
- Every tool call is logged in the terminal (`[agent] calling ...`, `[tool] ... returned ...`). Clients only get the final AI message text.

## Project structure

```
src/
  server.js                      Express app, 404 + JSON error handling
  config/env.js                  dotenv, required keys, defaults
  config/llm.js                  ChatGoogle (Gemini) model
  data/products.js               fictional catalogue (internal data)
  services/catalog.js            pure business logic (search, filter, stock, bundle)
  tools/catalogTools.js          tool() + Zod wrappers for the custom tools
  tools/searchTool.js            TavilySearch (external data)
  prompts/systemPrompt.js        agent instructions
  agent/shoppingAgent.js         createAgent + tool-logging middleware
  validation/validatePrompt.js   request validation (400 before the model is called)
  controllers/shoppingController.js
  routes/shoppingRoutes.js
  utils/extractText.js           final AI message -> plain text
scripts/check-catalog.js         direct tests of the business rules (no LLM)
requests.http                    sample requests
```

## Setup

Requires Node.js 20+.

```bash
npm install
cp .env.example .env   # then add your own keys
```

| Variable | Required | Default |
| --- | --- | --- |
| `GEMINI_API_KEY` | yes | - |
| `TAVILY_API_KEY` | yes | - |
| `GEMINI_MODEL` | no | `gemini-3.5-flash-lite` |
| `PORT` | no | `3006` |

## Run

```bash
npm start              # production
npm run dev            # auto-restart with nodemon
npm run test:catalog   # verify catalogue rules without calling the LLM
```

## Endpoint

### `POST /shopping/chat`

Request body:

```json
{ "prompt": "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?" }
```

- `prompt`: required string, 1-2000 characters after trimming.

Success (`200`):

```json
{ "response": "The ASUS Vivobook costs INR 55,000, has 16GB RAM and is in stock. The Dell Inspiron also meets the budget and RAM requirements but is out of stock." }
```

### Status codes

| Code | When | Body |
| --- | --- | --- |
| 200 | Agent produced a final answer | `{"response": "..."}` |
| 400 | Missing / non-string / empty / too long prompt, non-object body, or malformed JSON | `{"error": "..."}` |
| 404 | Unknown route | `{"error": "Not found"}` |
| 502 | Gemini/Tavily call failed (bad key, network, quota) or the agent returned no text | `{"error": "..."}` |

`GET /health` returns `{"status":"ok"}`.

## Sample requests (acceptance tests)

AI wording and tool order vary; check the terminal for the tool log.

```bash
# 1. Internal lookup -> INR 90,000 (search_product only, no web search)
curl -s -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Price of MacBook Air?"}'

# 2. Inclusive budget filter -> Lenovo, ASUS and Dell, with stock disclosed (Dell out of stock)
curl -s -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Laptops under or equal to INR 60,000?"}'

# 3. Stock check -> Dell Inspiron is out of stock
curl -s -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Is Dell Inspiron available?"}'

# 4. Recommendation -> ASUS Vivobook (Dell matches but is out of stock)
curl -s -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Recommend an available 16GB laptop within INR 60,000"}'

# 5. External comparison -> store price + Tavily results with links, notes model/config uncertainty
curl -s -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Compare ASUS Vivobook with online prices"}'

# 6. Bundle -> several lookups + calculate_bundle, budget-aware suggestion
curl -s -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Laptop and accessories within INR 60,000"}'

# 7. General question -> direct answer, no tools
curl -s -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" \
  -d '{"prompt":"What is an operating system?"}'

# 8. Validation error -> 400
curl -s -i -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" \
  -d '{"prompt":"   "}'
```

Example terminal log for request 4:

```
[request] POST /shopping/chat prompt="Recommend an available 16GB laptop within INR 60,000"
[agent] calling filter_products with {"category":"laptop","maxPrice":60000,"minRamGB":16}
[tool] filter_products returned: {"count":2,...}
[agent] filter_products finished in 1 ms
```

## Bonus

`calculate_bundle` takes `items: [{ productName, quantity }]` and an optional `budget`, validates them with Zod,
and returns line subtotals, the total, `withinBudget`, `remaining`, and problems such as unknown products or
insufficient stock.

All store prices and stock values are fictional.
