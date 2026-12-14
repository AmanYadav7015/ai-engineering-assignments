import mongoose from "mongoose";
// conversationId references Conversation._id by value. MongoDB does NOT enforce it like a SQL foreign key.
const schema = new mongoose.Schema(
  {
    conversationId: { type: String, required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
  },
  { timestamps: true, versionKey: false },
);
// Serves "this conversation's messages in chronological order"; _id breaks ties when createdAt is equal.
schema.index({ conversationId: 1, createdAt: 1, _id: 1 });
export default mongoose.model("Message", schema);
