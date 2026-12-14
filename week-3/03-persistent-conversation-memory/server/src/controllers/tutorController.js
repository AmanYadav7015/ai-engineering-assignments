import { askTutor } from "../services/tutor.service.js";
import { validateConversationId, validatePrompt } from "../utils/validation.js";

export function makeTutorController(store) {
  return {
    // POST /api/tutor/chat — unchanged contract from Assignment 01.
    async chat(req, res) {
      const { conversationId, prompt } = req.body ?? {};
      const error = validateConversationId(conversationId) ?? validatePrompt(prompt);
      if (error) return res.status(400).json({ error });
      // DB read error → 500 (before the model); model error → 502; DB write error → 500.
      const response = await askTutor(store, conversationId, prompt.trim());
      res.json({ conversationId, response });
    },

    async clear(req, res) {
      const error = validateConversationId(req.params.id);
      if (error) return res.status(400).json({ error });
      await store.clear(req.params.id);
      res.status(204).end();
    },
  };
}
