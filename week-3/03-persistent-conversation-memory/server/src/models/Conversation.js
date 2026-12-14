import mongoose from "mongoose";
// _id IS the client's conversation ID (a string such as a UUID), so no lookup table is needed.
const schema = new mongoose.Schema(
  {
    _id: { type: String, match: /^[A-Za-z0-9_-]{1,100}$/ },
    title: { type: String, required: true, maxlength: 100 },
  },
  { timestamps: true, versionKey: false },
);
schema.index({ updatedAt: -1 }); // GET /api/conversations sorts by latest activity
export default mongoose.model("Conversation", schema);
