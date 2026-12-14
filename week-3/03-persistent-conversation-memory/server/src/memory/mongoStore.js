// Same interface as the Map store from Assignment 01, but async and backed by MongoDB.
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

export function createMongoStore() {
  return {
    mode: "mongodb",

    // Only this conversation's messages, oldest first, transformed to { role, content } for the model.
    async getHistory(conversationId) {
      const docs = await Message.find({ conversationId }, { role: 1, content: 1, _id: 0 })
        .sort({ createdAt: 1, _id: 1 })
        .lean();
      return docs.map(({ role, content }) => ({ role, content }));
    },

    // Called only after a successful model answer.
    // 1) upsert metadata: the title is set on INSERT only, so it never changes later; updatedAt moves forward.
    // 2) insert the user + assistant pair. insertMany keeps array order and ObjectIds increase, so user < assistant.
    // Not atomic: if step 2 fails, the conversation exists with fewer messages (see README).
    async appendTurn(conversationId, userText, assistantText) {
      const now = new Date();
      await Conversation.updateOne(
        { _id: conversationId },
        { $setOnInsert: { title: userText.slice(0, 100), createdAt: now }, $set: { updatedAt: now } },
        { upsert: true, timestamps: false },
      );
      await Message.insertMany(
        [
          { _id: new mongoose.Types.ObjectId(), conversationId, role: "user", content: userText },
          { _id: new mongoose.Types.ObjectId(), conversationId, role: "assistant", content: assistantText },
        ],
        { ordered: true },
      );
    },

    async clear(conversationId) {
      await Message.deleteMany({ conversationId });
      const { deletedCount } = await Conversation.deleteOne({ _id: conversationId });
      return deletedCount > 0;
    },
  };
}
