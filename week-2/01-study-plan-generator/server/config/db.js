import mongoose from "mongoose";
export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) throw new Error("Set MONGO_URI in .env");
  // Fail fast instead of hanging when MongoDB is down.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  console.log("MongoDB connected:", mongoose.connection.name);
}
