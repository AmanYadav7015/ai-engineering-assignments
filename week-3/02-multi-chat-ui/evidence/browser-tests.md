# Week 3 · 02 — Browser test evidence

Recorded 2026-12-14. The React app (port 5181) talks to the Assignment 01 tutor (`MEMORY_MODE=map TRACE=1`, port 8101)
with real Gemini. The backend trace below is the server-side log of each `POST /api/tutor/chat`: it shows which
`conversationId` arrived and how many messages were sent to the model for it.

## Backend trace (sanitized)

```text
[trace] mode=map conversation=13ff54db-ad9f-4c8d-8356-0a2db097a738 → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Please remember it and reply brie…
[trace] mode=map conversation=13ff54db-ad9f-4c8d-8356-0a2db097a738 → model receives 4 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Please remember it and reply brie…
   2 assistant Got it! I will remember that your preferred language is JavaScript. …
   3 user      Which language do I prefer? One sentence.
[trace] mode=map conversation=d82ddd64-d6ca-40ab-92aa-344719a8e58b → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      What did I say my preferred language was in the other chat?
[trace] mode=map conversation=13ff54db-ad9f-4c8d-8356-0a2db097a738 → model receives 6 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Please remember it and reply brie…
   2 assistant Got it! I will remember that your preferred language is JavaScript. …
   3 user      Which language do I prefer? One sentence.
   4 assistant You prefer JavaScript.
   5 user      Show a one-line example in that language.
[trace] mode=map conversation=13ff54db-ad9f-4c8d-8356-0a2db097a738 → model receives 8 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Please remember it and reply brie…
   2 assistant Got it! I will remember that your preferred language is JavaScript. …
   3 user      Which language do I prefer? One sentence.
   4 assistant You prefer JavaScript.
   5 user      Show a one-line example in that language.
   6 assistant Here is a simple one-line example in JavaScript that prints a message …
   7 user      Explain closures in one sentence.
```

How to read it. Chat A = `13ff54db…`, chat B = `d82ddd64…`:

| Step (in the UI) | Request ID | Model input | Result |
| --- | --- | --- | --- |
| New tab: chat A, message 1 | `13ff54db…` | 2 (system + prompt) | "Got it! I will remember… JavaScript" |
| Chat A, message 2 | **same** `13ff54db…` | 4 (A's first turn included) | "You prefer JavaScript." |
| **+ New Chat** → chat B, asks about "the other chat" | **new** `d82ddd64…` | 2: **no A history** | "I don't know what you said in another chat…" |
| Switch back to A, follow-up "one-line example in that language" | `13ff54db…` | 6 | `console.log("Hello, World!");` (JavaScript) |
| A: send, then immediately click chat B and New Chat | `13ff54db…` | 8 | Chat B button `disabled: true`, New Chat `disabled: true`, active chat stayed A, reply went to A |

## Failure and refresh

| Scenario | Result |
| --- | --- |
| Backend returns 502 (restarted with an invalid key) | Red error "The AI service failed. Please try again."; the user message is marked *Not answered*; **no assistant bubble is created** ([ui-502-error.jpg](ui-502-error.jpg)) |
| Refresh the page | The list goes back to one empty "New chat" with a new UUID (`4b99b92f…`). Nothing is persisted, as stated in the sidebar. |
| Empty input | Send is disabled; Enter on an empty box does nothing |

The restart for the 502 test also emptied the server's Map: server RAM, UI state and model input are three separate things (see README).
