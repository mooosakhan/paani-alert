import mongoose from "mongoose";
import { config } from "../config";
import { ALL_MODELS } from "../models";

mongoose.set("strictQuery", "throw"); // ghalat naam ka filter chup chaap sab kuch na laye

export async function connectDb(uri = config.MONGODB_URI) {
  await mongoose.connect(uri, { autoIndex: false, serverSelectionTimeoutMS: 8000 });
  await Promise.all(ALL_MODELS.map((m) => m.createIndexes()));
}
export const disconnectDb = () => mongoose.disconnect();
