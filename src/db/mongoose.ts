import mongoose from "mongoose";

export async function connectDB(): Promise<typeof mongoose> {
  try {
    const uri = process.env.DATABASE_URL;

    if (!uri) {
      throw new Error("DATABASE_URL is not set");
    }

    mongoose.set("strictQuery", true);
    const connection = await mongoose.connect(uri);
    const dbName = connection.connection.db?.databaseName ?? "unknown";
    console.log(`✅ MongoDB connected (database: ${dbName})`);
    return mongoose;
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err);
    throw err;
  }
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
