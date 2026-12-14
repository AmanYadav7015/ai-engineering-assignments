# Week 2 · 01 — Personalized AI Study Plan Generator (StudyPilot extension)

The class StudyPilot app (React + Express + Mongoose + LangChain Gemini) extended so a student can
**preview** an AI study plan for a saved goal, edit it, and **save it only when satisfied**.
Preview and Regenerate never write to MongoDB.

<img src="evidence/ui-preview.jpg" width="720" alt="AI plan preview: 5 days, 7.5 hours, draft not saved" />

## Run locally

```bash
# MongoDB: any URI works. The one used here is a local Docker container:
docker run -d --name ai-course-mongo -p 27027:27017 mongo:7

cd server
cp .env.example .env        # add GEMINI_API_KEY (and change MONGO_URI if you use Atlas)
npm install
npm run seed                # synthetic goals: React (today+4, 1.5 h), due today, past, 46 days
npm run dev                 # http://localhost:8001

cd ../client
npm install
npm run dev                 # http://localhost:5173 → Plans page
```

`npm test` (in `server/`) runs 16 tests with a fake model against a separate `studypilot-test` database.

## API contract

### `POST /api/plans/preview`
```json
{ "goalId": "<existing goal id>" }
```
**200**
```json
{ "goalId": "...", "days": 5, "availableHours": 7.5, "goalVersion": "<goal updatedAt ISO>",
  "previewId": "<uuid>", "generatedPlan": "Day 1 (1.5 hours): ..." }
```
Never creates a document.

### `POST /api/plans/confirm`
```json
{ "goalId": "...", "goalVersion": "<from preview>", "previewId": "<from preview>", "generatedPlan": "<text the student approved>" }
```
**201**: the saved `StudyPlan` with `source: "ai"`. The saved text is the **student-approved, editable draft**: it may
contain the student's own edits and is not presented as verified model output. The model is **not** called again.

| Status | When |
| --- | --- |
| 400 | invalid/missing `goalId`, past deadline, more than 30 days, blank `generatedPlan`, text over 50,000 characters, missing `goalVersion`, malformed JSON |
| 404 | goal does not exist |
| 409 | goal edited after the preview (stale `goalVersion`), or the same `previewId` confirmed twice (bonus) |
| 502 | Gemini failed or returned empty text, so nothing is saved |
| 500 | database error |

The rest of StudyPilot (goals CRUD, manual plans, stateless `POST /api/ai/chat`) is unchanged. The old coupled
`POST /api/plans/generate` (generate **and** save) was removed and replaced by preview + confirm.

## How it works

```text
Plans page ─ select goal ─► POST /preview ─► load goal from MongoDB ─► planWindow() (JS)
                                               │  400 past / >30 days (no model call)
                                               ▼
                                   planner.service → GoalPrompt → Gemini
                                               ▼
                    { days, availableHours, goalVersion, previewId, generatedPlan }   (nothing saved)
student edits text ─► POST /confirm ─► reload goal ─► same date checks ─► updatedAt === goalVersion ?
                                               │ no → 409 "generate a new preview"
                                               ▼
                                   StudyPlan.create({ source: "ai", previewId })  → 201
```

| File | Responsibility |
| --- | --- |
| `server/utils/planWindow.js` | inclusive UTC calendar days, 1–30 day rule, hour budget (pure functions, unit tested) |
| `server/prompts/GoalPrompt.js` | system prompt (hard rules) + user prompt built from the **database** goal |
| `server/services/llm.service.js` | one reusable `ChatGoogle` model; `invokeText()` returns text or throws `AIServiceError` |
| `server/services/planner.service.js` | builds the messages and calls the model; never touches MongoDB |
| `server/controllers/ai.js` | `previewPlan`, `confirmPlan` (validation, 404/409, save) |
| `client/src/components/AiPlanner.jsx` | preview / regenerate / edit / save / discard with loading and error states |

### What the model does vs. what the code enforces
- **Model:** writes the day-by-day content: which topic on which day, activities, practice and revision.
- **JavaScript and MongoDB:** everything that must be true. The client cannot send hours or a deadline; they always come
  from the saved goal. Day count and budget are computed in `planWindow()`. Past and over-30-day goals are rejected
  **before** any model call. Persistence happens only in `/confirm`, after a version check.
- A prompt instruction such as "don't exceed 7.5 hours" is a request, not a guarantee. The model can still produce
  6 days or 9 hours. Hard constraints are therefore enforced in code, and the student reviews the text before saving it.
- **Days:** today and the deadline are both counted (`Math.round((deadlineUTC - todayUTC) / 1 day) + 1`), using UTC
  calendar dates so the time of day does not matter.

### Bonus: duplicate confirmation
Each preview gets a `previewId` (UUID). `StudyPlan.previewId` has a unique (partial) index, so a double click, a retry or a
second tab confirming the same preview gets **409** and only one plan exists. The UI also disables Save after success.

## Tests

### Automated (`npm test`): 16 passing
Unit tests for day counting (5 days for today + 4, a deadline of today, time-of-day, month/year boundaries, 30/31 days)
plus API tests with a fake model and a real MongoDB test database:

| Acceptance scenario | Test result |
| --- | --- |
| Goal 4 days after today, 1.5 h/day | 200, `days: 5`, `availableHours: 7.5`; prompt contains topics, proficiency, 5 days, 7.5 h |
| Deadline today | `days: 1` |
| Past deadline / 31+ days | 400, **0 model calls** |
| Preview + regenerate | 2 model calls, **0** StudyPlan documents |
| Confirm preview | 201, one plan, `source: "ai"`, correct `goalId`, edited text kept, **no** extra model call |
| Goal edited after preview | 409, nothing saved |
| Invalid ID / unknown ID | 400 / 404, no model call |
| Empty model answer / provider error | 502, nothing saved |
| Blank text / 50,001 characters / missing version | 400 |
| Confirm the same preview twice (bonus) | 201 then 409, one plan |

### Live run with Gemini
[`evidence/api-tests.md`](evidence/api-tests.md) has 12 real requests against the running server, with MongoDB counts
before and after (0 after two previews, 1 after confirm, still 1 after the 409s). One generated plan is in
[`evidence/sample-plan.txt`](evidence/sample-plan.txt): 5 days × 1.5 hours, "Total: 7.5 hours", all three topics, daily
practice and a final review day. I checked the time allocations by hand: each day's minutes add up to 90.

| Preview (not saved yet) | After "Save this plan" |
| --- | --- |
| <img src="evidence/ui-preview.jpg" width="420" /> | <img src="evidence/ui-saved-plan.jpg" width="420" /> |

## Limitations
- Single-user classroom app: no authentication, so run it locally with synthetic data only.
- The model can still ignore the format or budget; the student review step exists for that. A stricter version could
  parse the plan and reject it if it has the wrong number of days.
