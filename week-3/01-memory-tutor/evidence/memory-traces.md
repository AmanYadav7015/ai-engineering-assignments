# Week 3 · 01 — Memory traces (real Gemini)

Generated 2026-12-14 with `gemini-3.5-flash-lite`. Each `[trace]` block is the sanitized list of messages the model received for that request (role + first 70 characters; the system prompt is abbreviated). Answers are quoted below each trace. All conversations are synthetic.

## Milestone 1 — stateless (system + current prompt only)

**chat-A** → `My preferred language is JavaScript. Just reply OK.`  
**HTTP 200**
```text
[trace] mode=stateless conversation=chat-A → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Just reply OK.
```
> OK.

**chat-B** → `My preferred language is Python. Just reply OK.`  
**HTTP 200**
```text
[trace] mode=stateless conversation=chat-B → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is Python. Just reply OK.
```
> OK.

**chat-A** → `Which programming language do I prefer? Answer in one sentence.`  
**HTTP 200**
```text
[trace] mode=stateless conversation=chat-A → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      Which programming language do I prefer? Answer in one sentence.
```
> I don't know which programming language you prefer because you haven't mentioned it in our conversation yet!

## Milestone 2 — one shared array (unsafe)

**chat-A** → `My preferred language is JavaScript. Just reply OK.`  
**HTTP 200**
```text
[trace] mode=array conversation=chat-A → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Just reply OK.
```
> OK.

**chat-B** → `My preferred language is Python. Just reply OK.`  
**HTTP 200**
```text
[trace] mode=array conversation=chat-B → model receives 4 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Just reply OK.
   2 assistant OK.
   3 user      My preferred language is Python. Just reply OK.
```
> OK.

**chat-A** → `Which programming language do I prefer? Answer in one sentence.`  
**HTTP 200**
```text
[trace] mode=array conversation=chat-A → model receives 6 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Just reply OK.
   2 assistant OK.
   3 user      My preferred language is Python. Just reply OK.
   4 assistant OK.
   5 user      Which programming language do I prefer? Answer in one sentence.
```
> You prefer Python based on our conversation.

## Milestone 3 — Map keyed by conversationId (final)

**chat-A** → `My preferred language is JavaScript. Just reply OK.`  
**HTTP 200**
```text
[trace] mode=map conversation=chat-A → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Just reply OK.
```
> OK.

**chat-B** → `My preferred language is Python. Just reply OK.`  
**HTTP 200**
```text
[trace] mode=map conversation=chat-B → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is Python. Just reply OK.
```
> OK.

**chat-A** → `Which programming language do I prefer? Answer in one sentence.`  
**HTTP 200**
```text
[trace] mode=map conversation=chat-A → model receives 4 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Just reply OK.
   2 assistant OK.
   3 user      Which programming language do I prefer? Answer in one sentence.
```
> You prefer JavaScript, as you mentioned earlier in our conversation.

**chat-B** → `Which programming language do I prefer? Answer in one sentence.`  
**HTTP 200**
```text
[trace] mode=map conversation=chat-B → model receives 4 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is Python. Just reply OK.
   2 assistant OK.
   3 user      Which programming language do I prefer? Answer in one sentence.
```
> You prefer Python, as you mentioned earlier!

**chat-A** → `I am a beginner learning closures. Explain with a small example in my preferred language.`  
**HTTP 200**
```text
[trace] mode=map conversation=chat-A → model receives 6 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Just reply OK.
   2 assistant OK.
   3 user      Which programming language do I prefer? Answer in one sentence.
   4 assistant You prefer JavaScript, as you mentioned earlier in our conversation.
   5 user      I am a beginner learning closures. Explain with a small example in my …
```
> A **closure** is a function that remembers and has access to variables from its outer scope, even after that outer function has finished running. 
> Here is a simple example in JavaScript:
> ```javascript
> function makeGreeter(name) {
>   // 'name' is a variable in the outer function
>   return function() {
>     console.log("Hello, " + name + "!");
>   };
> }
> const greetJohn = makeGreeter("John");
> greetJohn(); // Output: Hello, John!
> ```
> Even though `makeGreeter` has finished executing, the inner function still remembers the `name` ("John") because of closure!

**chat-A** → `Simplify the previous example even more.`  
**HTTP 200**
```text
[trace] mode=map conversation=chat-A → model receives 8 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is JavaScript. Just reply OK.
   2 assistant OK.
   3 user      Which programming language do I prefer? Answer in one sentence.
   4 assistant You prefer JavaScript, as you mentioned earlier in our conversation.
   5 user      I am a beginner learning closures. Explain with a small example in my …
   6 assistant A **closure** is a function that remembers and has access to variables…
   7 user      Simplify the previous example even more.
```
> Here is an even simpler example:
> ```javascript
> function createCounter() {
>   let count = 0; // The inner function "closes over" this variable
>   
>   return function() {
>     count++;
>     console.log(count);
>   };
> }
> const countUp = createCounter();
> countUp(); // Output: 1
> countUp(); // Output: 2
> ```
> Here, the returned function remembers `count` and adds to it every time you call `countUp()`, even though `createCounter` is finished running!

### Clear chat A, then B is unaffected

**DELETE /api/tutor/conversations/chat-A** → **HTTP 204**

**chat-A** → `Which programming language do I prefer? Answer in one sentence.`  
**HTTP 200**
```text
[trace] mode=map conversation=chat-A → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      Which programming language do I prefer? Answer in one sentence.
```
> I don't know which programming language you prefer, since you haven't mentioned it in our conversation yet. 
> Which language are you working with today, or would you like to pick one to learn?

**chat-B** → `Remind me which language I prefer, in one sentence.`  
**HTTP 200**
```text
[trace] mode=map conversation=chat-B → model receives 6 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is Python. Just reply OK.
   2 assistant OK.
   3 user      Which programming language do I prefer? Answer in one sentence.
   4 assistant You prefer Python, as you mentioned earlier!
   5 user      Remind me which language I prefer, in one sentence.
```
> You told me earlier that your preferred programming language is Python.

### Validation

**chat-A** → `   `  
**HTTP 400**
> prompt must be a non-empty string

**bad id!** → `hello`  
**HTTP 400**
> conversationId must be 1–100 letters, digits, hyphens or underscores

### Model failure (deliberately invalid API key) leaves history unchanged

**chat-B** → `This request will fail.`  
**HTTP 502**
```text
[trace] mode=map conversation=chat-B → model receives 8 messages
   0 system    (tutor system prompt)
   1 user      My preferred language is Python. Just reply OK.
   2 assistant OK.
   3 user      Which programming language do I prefer? Answer in one sentence.
   4 assistant You prefer Python, as you mentioned earlier!
   5 user      Remind me which language I prefer, in one sentence.
   6 assistant You told me earlier that your preferred programming language is Python…
   7 user      This request will fail.
```
> The AI service failed. Please try again.

> chat-B history length before: **6**, after the failed request: **6**

### Restart (new process state)

**chat-B** → `Which programming language do I prefer? Answer in one sentence.`  
**HTTP 200**
```text
[trace] mode=map conversation=chat-B → model receives 2 messages
   0 system    (tutor system prompt)
   1 user      Which programming language do I prefer? Answer in one sentence.
```
> You haven't mentioned which programming language you prefer yet in our conversation! 
> Let's stick to programming—what language would you like to learn or talk about today?
