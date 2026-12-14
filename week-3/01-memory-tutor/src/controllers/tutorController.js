import { askTutor } from "../services/tutor.service.js";
import { validateConversationId, validatePrompt } from "../utils/validation.js";

export function makeTutorController(store) {
  return {
    // POST /api/tutor/chat  { conversationId, prompt } → { conversationId, response }
    async chat(req, res) {
      const { conversationId, prompt } = req.body ?? {};
      const error = validateConversationId(conversationId) ?? validatePrompt(prompt);
      if (error) return res.status(400).json({ error });
      const response = await askTutor(store, conversationId, prompt.trim());
      res.json({ conversationId, response });
    },

    // DELETE /api/tutor/conversations/:id → 204 (also for an unknown ID: the result is the same, empty history)
    async clear(req, res) {
      const error = validateConversationId(req.params.id);
      if (error) return res.status(400).json({ error });
      await store.clear(req.params.id);
      res.status(204).end();
    },
  };
}
