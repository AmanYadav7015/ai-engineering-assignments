// Plain database reads. No model call happens here.
import Conversation from "../models/Conversation.js";
import { validateConversationId } from "../utils/validation.js";

// GET /api/conversations → [{ id, title, updatedAt }], latest activity first
export async function listConversations(req, res) {
  const docs = await Conversation.find({}, { title: 1, updatedAt: 1 }).sort({ updatedAt: -1, _id: 1 }).lean();
  res.json(docs.map((c) => ({ id: c._id, title: c.title, updatedAt: c.updatedAt })));
}

// GET /api/conversations/:id/messages → { conversationId, messages: [{ role, content }] }
export function makeGetMessages(store) {
  return async function getMessages(req, res) {
    const error = validateConversationId(req.params.id);
    if (error) return res.status(400).json({ error });
    if (!(await Conversation.exists({ _id: req.params.id }))) return res.status(404).json({ error: "Conversation not found" });
    res.json({ conversationId: req.params.id, messages: await store.getHistory(req.params.id) });
  };
}
