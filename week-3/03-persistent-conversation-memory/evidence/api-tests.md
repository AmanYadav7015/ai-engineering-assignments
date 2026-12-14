# Week 3 · 03 — API and database evidence (real Gemini)

Generated 2026-12-14 with `gemini-3.5-flash-lite` and a local MongoDB 7 container. Conversation A = `a1f3c9e2-7b6d-4e21-9c55-0d8e4b7a1111`, B = `b2e4d0f3-8c7e-4f32-8d66-1e9f5c8b2222` (synthetic). `[trace]` blocks show the messages loaded from MongoDB and sent to the model.

## 1. Fresh ID, first successful turn

**POST /api/tutor/chat** `a1f3c9e2…` → `My preferred language is JavaScript. Just reply OK.`  
**HTTP 200**
```text
[trace] mode=mongodb conversation=a1f3c9e2-7b6d-4e21-9c55-0d8e4b7a1111 → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Just reply OK.
```
> OK.

> MongoDB after the first turn: conversations **1**, messages **2** (A: 2, B: 0)

## 2. Second turn, same ID

**POST /api/tutor/chat** `a1f3c9e2…` → `I am a beginner learning closures. Explain with a tiny example in my preferred language.`  
**HTTP 200**
```text
[trace] mode=mongodb conversation=a1f3c9e2-7b6d-4e21-9c55-0d8e4b7a1111 → model receives 4 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Just reply OK.
   2 assistant OK.
   3 user      I am a beginner learning closures. Explain with a tiny example in my p…
```
> A **closure** is a function that remembers the variables outside of it, even after that outer function has finished running. It's like having a backpack of data that travels with the function!
> Here is a tiny example in JavaScript:
> ```javascript
> function makeGreeter(name) {
>   // 'name' is in the outer function
>   return function() {
>     console.log("Hello, " + name);
>   };
> }
> const sayHelloToAlice = makeGreeter("Alice");
> sayHelloToAlice(); // Output: Hello, Alice
> ```
> Even though `makeGreeter` has finished running, the inner function still remembers that `name` was `"Alice"`. 
> Would you like to try changing this example, or shall we look at another one?

> MongoDB after the second turn: conversations **1**, messages **4** (A: 4, B: 0)

## 3. Restart, then reuse the ID

_Server closed, MongoDB disconnected, then reconnected with a brand-new app and store._

**POST /api/tutor/chat** `a1f3c9e2…` → `Simplify the previous example and remind me which language I prefer.`  
**HTTP 200**
```text
[trace] mode=mongodb conversation=a1f3c9e2-7b6d-4e21-9c55-0d8e4b7a1111 → model receives 6 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Just reply OK.
   2 assistant OK.
   3 user      I am a beginner learning closures. Explain with a tiny example in my p…
   4 assistant A **closure** is a function that remembers the variables outside of it…
   5 user      Simplify the previous example and remind me which language I prefer.
```
> Here is a super simple version of the closure:
> ```javascript
> function outer() {
>   let message = "Hi!";
>   return function() {
>     console.log(message);
>   };
> }
> const myFunc = outer();
> myFunc(); // Output: Hi!
> ```
> And based on our chat, your preferred programming language is **JavaScript**!

> MongoDB after the restart turn: conversations **1**, messages **6** (A: 6, B: 0)

## 4. Different ID is isolated

**POST /api/tutor/chat** `b2e4d0f3…` → `Which programming language do I prefer? Answer in one sentence.`  
**HTTP 200**
```text
[trace] mode=mongodb conversation=b2e4d0f3-8c7e-4f32-8d66-1e9f5c8b2222 → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      Which programming language do I prefer? Answer in one sentence.
```
> You haven't mentioned which programming language you prefer yet in our conversation! 
> Would you like to pick a language like Python or JavaScript so we can write some code together?

## 5. List conversations (latest activity first)

**GET /api/conversations** → **HTTP 200**
```json
[
  {
    "id": "b2e4d0f3-8c7e-4f32-8d66-1e9f5c8b2222",
    "title": "Which programming language do I prefer? Answer in one sentence.",
    "updatedAt": "2026-12-14T09:17:04.057Z"
  },
  {
    "id": "a1f3c9e2-7b6d-4e21-9c55-0d8e4b7a1111",
    "title": "My preferred language is JavaScript. Just reply OK.",
    "updatedAt": "2026-12-14T09:17:03.463Z"
  }
]
```

## 6. Read an existing and an unknown conversation

**GET /api/conversations/b2e4d0f3-8c7e-4f32-8d66-1e9f5c8b2222/messages** → **HTTP 200**
```json
{
  "conversationId": "b2e4d0f3-8c7e-4f32-8d66-1e9f5c8b2222",
  "messages": [
    {
      "role": "user",
      "content": "Which programming language do I prefer? Answer in one sentence."
    },
    {
      "role": "assistant",
      "content": "You haven't mentioned which programming language you prefer yet in our conversation! \n\nWould you like to pick a language like Python or JavaScript so we can write some code together?"
    }
  ]
}
```

**GET /api/conversations/does-not-exist/messages** → **HTTP 404**
```json
{
  "error": "Conversation not found"
}
```

## 7. Validation

**POST /api/tutor/chat** `a1f3c9e2…` → `   `  
**HTTP 400**
> prompt must be a non-empty string

## 8. Provider failure (invalid API key) writes nothing

> MongoDB before: conversations **2**, messages **8** (A: 6, B: 2)

**POST /api/tutor/chat** `b2e4d0f3…` → `This request will fail at the provider.`  
**HTTP 502**
```text
[trace] mode=mongodb conversation=b2e4d0f3-8c7e-4f32-8d66-1e9f5c8b2222 → model receives 4 messages
   0 system    (tutor system prompt)
   1 user      Which programming language do I prefer? Answer in one sentence.
   2 assistant You haven't mentioned which programming language you prefer yet in our…
   3 user      This request will fail at the provider.
```
> The AI service failed. Please try again.

> MongoDB after: conversations **2**, messages **8** (A: 6, B: 2)

## 9. Database unavailable (`docker stop ai-course-mongo`)

**POST /api/tutor/chat** `b2e4d0f3…` → `Is anyone there?`  
**HTTP 500**
> Database error. Your message was not saved.

**GET /api/conversations** → **HTTP 500**
```json
{
  "error": "Database error. Your message was not saved."
}
```

> MongoDB after `docker start` (nothing was written during the outage): conversations **2**, messages **8** (A: 6, B: 2)

## 10. Synthetic records in MongoDB

`conversations`
```json
[
  {
    "_id": "a1f3c9e2-7b6d-4e21-9c55-0d8e4b7a1111",
    "createdAt": "2026-12-14T09:17:01.089Z",
    "title": "My preferred language is JavaScript. Just reply OK.",
    "updatedAt": "2026-12-14T09:17:03.463Z"
  },
  {
    "_id": "b2e4d0f3-8c7e-4f32-8d66-1e9f5c8b2222",
    "createdAt": "2026-12-14T09:17:04.057Z",
    "title": "Which programming language do I prefer? Answer in one sentence.",
    "updatedAt": "2026-12-14T09:17:04.057Z"
  }
]
```

`messages` for B (A has 6 more, omitted)
```json
[
  {
    "_id": "6b1fb41060a40f6fd8491191",
    "conversationId": "b2e4d0f3-8c7e-4f32-8d66-1e9f5c8b2222",
    "role": "user",
    "content": "Which programming language do I prefer? Answer in one sentence.",
    "createdAt": "2026-12-14T09:17:04.059Z",
    "updatedAt": "2026-12-14T09:17:04.059Z"
  },
  {
    "_id": "6b1fb41060a40f6fd8491192",
    "conversationId": "b2e4d0f3-8c7e-4f32-8d66-1e9f5c8b2222",
    "role": "assistant",
    "content": "You haven't mentioned which programming language you prefer yet in our conversation! \n\nWould you like to pick a language like Python or JavaScript so we can write some code together?",
    "createdAt": "2026-12-14T09:17:04.059Z",
    "updatedAt": "2026-12-14T09:17:04.059Z"
  }
]
```

Indexes on `messages`: `[{"_id":1},{"conversationId":1,"createdAt":1,"_id":1}]`
