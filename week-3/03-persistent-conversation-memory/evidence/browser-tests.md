# Week 3 · 03 (bonus) — Browser evidence: reopen after restart and refresh

Recorded 2026-12-14 with real Gemini.

1. Opened http://localhost:5183 and asked in a new chat (`1079d97f…`): "I am learning Python for loops. Give me a two-line example that prints 1 to 3."
2. **Stopped the backend process** (`kill`) and started it again: `MongoDB connected: persistent-tutor`.
3. **Refreshed the page.** The sidebar was rebuilt from `GET /api/conversations` (latest activity first).
4. Clicked the Python chat. `GET /api/conversations/1079d97f…/messages` restored the 2 saved messages.
5. Asked "Now change that example to count down from 3 to 1." The model used the stored history:

```text
[trace] mode=mongodb conversation=1079d97f-336e-4337-9960-3c4563679796 → model receives 4 messages
   0 system    (tutor system prompt)
   1 user      I am learning Python for loops. Give me a two-line example that prints…
   2 assistant Hello! I'd love to help you with Python `for` loops. Here is a two-l…
   3 user      Now change that example to count down from 3 to 1.
```

The answer was `for number in range(3, 0, -1): print(number)`, which builds on the earlier example even though the
server had restarted ([ui-reopened-after-restart.jpg](ui-reopened-after-restart.jpg)).
[ui-list-after-refresh.jpg](ui-list-after-refresh.jpg) shows the restored list after another refresh. Saved chats
load their messages only when opened.
