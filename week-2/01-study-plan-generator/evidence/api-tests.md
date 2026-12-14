# Week 2 · 01 — API evidence

Generated 2026-12-14 against a local server with **real Gemini** (`gemini-3.5-flash-lite`) and a local MongoDB. Long plan texts are cut at 600 characters here; the full first plan is in [sample-plan.txt](sample-plan.txt).

> MongoDB `studyplans` count before any request: **0**

### 1. Preview: React goal, deadline today + 4, 1.5 h/day
```http
POST /api/plans/preview
{
  "goalId": "6b1fb0839da8053ecc96bd8c"
}
```
**HTTP 200**
```json
{
  "goalId": "6b1fb0839da8053ecc96bd8c",
  "days": 5,
  "availableHours": 7.5,
  "goalVersion": "2026-12-14T09:01:55.886Z",
  "previewId": "5fcf9c64-0efe-45d4-94db-63caeae1c509",
  "generatedPlan": "Day 1 (1.5 hours): Introduction to React Hooks\n- learn useState and useEffect fundamentals for 50 minutes\n- revision and self-check on component lifecycle and state for 20 minutes\n- practice: build a simple counter and toggle switch component for 20 minutes\n\nDay 2 (1.5 hours): Advanced Hooks (useContext, useRef, and custom hooks)\n- learn context API, ref manipulation, and custom hook creation for 50 minutes\n- revision and self-check on hook rules and data sharing for 20 minutes\n- practice: create a custom useLocalStorage hook and theme toggler for 20 minutes\n\nDay 3 (1.5 hours): React Router Ba …[1410 chars]"
}
```

### 2. Regenerate (second preview, same goal)
```http
POST /api/plans/preview
{
  "goalId": "6b1fb0839da8053ecc96bd8c"
}
```
**HTTP 200**
```json
{
  "goalId": "6b1fb0839da8053ecc96bd8c",
  "days": 5,
  "availableHours": 7.5,
  "goalVersion": "2026-12-14T09:01:55.886Z",
  "previewId": "94499035-df8a-4907-b618-dc90a4446276",
  "generatedPlan": "Day 1 (1.5 hours): Introduction to React Hooks\n- Learn useState and useEffect fundamentals with simple examples (60 minutes)\n- practice: build a basic counter component with a toggle effect (30 minutes)\n\nDay 2 (1.5 hours): Advanced Hooks (useContext and useRef)\n- Learn global state sharing with Context API and DOM access with useRef (60 minutes)\n- practice: create a simple theme switcher using useContext (30 minutes)\n\nDay 3 (1.5 hours): React Routing Basics\n- Learn React Router setup, BrowserRouter, Routes, and Link (60 minutes)\n- practice: build a multi-page layout with Home, About, and Conta …[1078 chars]"
}
```

> MongoDB `studyplans` count after two previews (must still be 0): **0**

### 3. Deadline today → one-day plan
```http
POST /api/plans/preview
{
  "goalId": "6b1fb0839da8053ecc96bd8e"
}
```
**HTTP 200**
```json
{
  "goalId": "6b1fb0839da8053ecc96bd8e",
  "days": 1,
  "availableHours": 2,
  "goalVersion": "2026-12-14T09:01:55.910Z",
  "previewId": "d8dacec8-2abf-48a3-ab67-14b356973443",
  "generatedPlan": "Day 1 (2 hours): Scope and Closures\n- Review lexical scope and execution contexts: 30 minutes\n- Understand closure mechanics and practical use cases (data privacy, currying): 45 minutes\n- Practice: Write and debug three closure-based state management functions: 30 minutes\n- Revision and self-check on common closure gotchas (like loops): 15 minutes\n\nTotal: 2 hours"
}
```

### 4. Past deadline → 400 (no model call)
```http
POST /api/plans/preview
{
  "goalId": "6b1fb0839da8053ecc96bd90"
}
```
**HTTP 400**
```json
{
  "error": "The goal's deadline has already passed"
}
```

### 5. Deadline 46 days away → 400 (no model call)
```http
POST /api/plans/preview
{
  "goalId": "6b1fb0839da8053ecc96bd92"
}
```
**HTTP 400**
```json
{
  "error": "AI plans support at most 30 days; this goal needs 46"
}
```

### 6. Invalid ID → 400
```http
POST /api/plans/preview
{
  "goalId": "not-an-id"
}
```
**HTTP 400**
```json
{
  "error": "A valid goalId is required"
}
```

### 7. Unknown ID → 404
```http
POST /api/plans/preview
{
  "goalId": "64b000000000000000000000"
}
```
**HTTP 404**
```json
{
  "error": "Study goal not found"
}
```

### 8. Confirm preview 2 (student-approved text)
```http
POST /api/plans/confirm
{
  "goalId": "6b1fb0839da8053ecc96bd8c",
  "goalVersion": "2026-12-14T09:01:55.886Z",
  "previewId": "94499035-df8a-4907-b618-dc90a4446276",
  "generatedPlan": "Day 1 (1.5 hours): Introduction to React Hooks\n- Learn useState and useEffect fundamentals with simple examples (60 minutes)\n- practice: build a basic counter component with a toggle effect (30 minutes)\n\nDay 2 (1.5 hours): Advanced Hooks (useContext and useRef)\n- Learn global state sharing with Context API and DOM access with useRef (60 minutes)\n- practice: create a simple theme switcher using useContext (30 minutes)\n\nDay 3 (1.5 hours): React Routing Basics\n- Learn React Router setup, BrowserRouter, Routes, and Link (60 minutes)\n- practice: build a multi-page layout with Home, About, and Conta …[1078 chars]"
}
```
**HTTP 201**
```json
{
  "goalId": "6b1fb0839da8053ecc96bd8c",
  "title": "AI Study Plan: React",
  "generatedPlan": "Day 1 (1.5 hours): Introduction to React Hooks\n- Learn useState and useEffect fundamentals with simple examples (60 minutes)\n- practice: build a basic counter component with a toggle effect (30 minutes)\n\nDay 2 (1.5 hours): Advanced Hooks (useContext and useRef)\n- Learn global state sharing with Context API and DOM access with useRef (60 minutes)\n- practice: create a simple theme switcher using useContext (30 minutes)\n\nDay 3 (1.5 hours): React Routing Basics\n- Learn React Router setup, BrowserRouter, Routes, and Link (60 minutes)\n- practice: build a multi-page layout with Home, About, and Conta …[1078 chars]",
  "source": "ai",
  "previewId": "94499035-df8a-4907-b618-dc90a4446276",
  "tasks": [],
  "_id": "6b1fb08a43a181d0440f0e00",
  "createdAt": "2026-12-14T09:02:02.795Z",
  "updatedAt": "2026-12-14T09:02:02.795Z",
  "__v": 0
}
```

> MongoDB `studyplans` count after confirm (must be 1): **1**

### 9. Bonus: confirm the same preview again → 409
```http
POST /api/plans/confirm
{
  "goalId": "6b1fb0839da8053ecc96bd8c",
  "goalVersion": "2026-12-14T09:01:55.886Z",
  "previewId": "94499035-df8a-4907-b618-dc90a4446276",
  "generatedPlan": "Day 1 (1.5 hours): Introduction to React Hooks\n- Learn useState and useEffect fundamentals with simple examples (60 minutes)\n- practice: build a basic counter component with a toggle effect (30 minutes)\n\nDay 2 (1.5 hours): Advanced Hooks (useContext and useRef)\n- Learn global state sharing with Context API and DOM access with useRef (60 minutes)\n- practice: create a simple theme switcher using useContext (30 minutes)\n\nDay 3 (1.5 hours): React Routing Basics\n- Learn React Router setup, BrowserRouter, Routes, and Link (60 minutes)\n- practice: build a multi-page layout with Home, About, and Conta …[1078 chars]"
}
```
**HTTP 409**
```json
{
  "error": "This preview has already been saved"
}
```

### 10. Edit the goal after preview 1 (hoursPerDay 1.5 → 2)
```http
PATCH /api/goals/6b1fb0839da8053ecc96bd8c
{
  "hoursPerDay": 2
}
```
**HTTP 200**
```json
{
  "_id": "6b1fb0839da8053ecc96bd8c",
  "subject": "React",
  "__v": 0,
  "createdAt": "2026-12-14T09:01:55.886Z",
  "deadline": "2026-12-18T00:00:00.000Z",
  "hoursPerDay": 2,
  "proficiency": "Beginner",
  "status": "active",
  "topics": [
    "Hooks",
    "Routing",
    "Redux"
  ],
  "updatedAt": "2026-12-14T09:02:02.810Z"
}
```

### 11. Confirm the stale preview 1 → 409
```http
POST /api/plans/confirm
{
  "goalId": "6b1fb0839da8053ecc96bd8c",
  "goalVersion": "2026-12-14T09:01:55.886Z",
  "previewId": "5fcf9c64-0efe-45d4-94db-63caeae1c509",
  "generatedPlan": "Day 1 (1.5 hours): Introduction to React Hooks\n- learn useState and useEffect fundamentals for 50 minutes\n- revision and self-check on component lifecycle and state for 20 minutes\n- practice: build a simple counter and toggle switch component for 20 minutes\n\nDay 2 (1.5 hours): Advanced Hooks (useContext, useRef, and custom hooks)\n- learn context API, ref manipulation, and custom hook creation for 50 minutes\n- revision and self-check on hook rules and data sharing for 20 minutes\n- practice: create a custom useLocalStorage hook and theme toggler for 20 minutes\n\nDay 3 (1.5 hours): React Router Ba …[1410 chars]"
}
```
**HTTP 409**
```json
{
  "error": "The goal changed after this preview. Generate a new preview before saving."
}
```

### 12. Confirm blank text → 400
```http
POST /api/plans/confirm
{
  "goalId": "6b1fb0839da8053ecc96bd8c",
  "goalVersion": "2026-12-14T09:01:55.886Z",
  "generatedPlan": "   "
}
```
**HTTP 400**
```json
{
  "error": "generatedPlan must be non-empty text"
}
```

> MongoDB `studyplans` count at the end (still 1): **1**

### Saved document in MongoDB
```json
{
  "_id": "6b1fb08a43a181d0440f0e00",
  "goalId": "6b1fb0839da8053ecc96bd8c",
  "title": "AI Study Plan: React",
  "source": "ai",
  "previewId": "94499035-df8a-4907-b618-dc90a4446276",
  "generatedPlan": "Day 1 (1.5 hours): Introduction to React Hooks\n- Learn useState and useEffect fundamentals with simple examples (60 minutes)\n- practice: build a basic counter component with a toggle effect (30 minutes)\n\nDay 2 (1.5 hours): Advanced Hooks (useContext and useRef)\n- Learn global state sharing with Context API and DOM access with useRef (60 minutes)\n- practice: create a simple theme switcher using useContext (30 minutes)\n\nDay 3 (1.5 hours): React Routing Basics\n- Learn React Router setup, BrowserRouter, Routes, and Link (60 minutes)\n- practice: build a multi-page layout with Home, About, and Conta …[1078 chars]",
  "createdAt": "2026-12-14T09:02:02.795Z"
}
```