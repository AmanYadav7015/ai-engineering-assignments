import mongoose from "mongoose";

// Fail fast when MongoDB is unreachable so the API answers 500 instead of hanging.
mongoose.set("bufferTimeoutMS", 3000);

export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) throw new Error("Set MONGO_URI in .env");
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
  console.log("MongoDB connected:", mongoose.connection.name);
}
