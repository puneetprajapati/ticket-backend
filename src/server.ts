import cors from "cors";
import dotenv from "dotenv";
import express, { type Express, type Request, type Response } from "express";
import { connectDB } from "./db/mongoose";
import { errorHandler } from "./middleware/errorHandler";
import commentRoutes from "./routes/commentRoutes";
import ticketRoutes from "./routes/ticketRoutes";
import userRoutes from "./routes/userRoutes";

dotenv.config();

export function createApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  app.use("/api", ticketRoutes);
  app.use("/api", commentRoutes);
  app.use("/api", userRoutes);

  app.use(errorHandler);

  return app;
}

function resolvePort(rawPort: string | undefined): number {
  if (rawPort === undefined || rawPort === "") {
    return 3000;
  }

  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(
      `Invalid PORT "${rawPort}": must be an integer between 0 and 65535`
    );
  }

  return port;
}

const app = createApp();

async function start(): Promise<void> {
  await connectDB();
  const PORT = resolvePort(process.env.PORT);
  const server = app.listen(PORT, () => {
    const address = server.address();
    const boundPort =
      typeof address === "object" && address !== null ? address.port : PORT;
    console.log(`Server listening on port ${boundPort}`);
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      console.error(
        `Port ${PORT} is already in use. Stop the other process with: fuser -k ${PORT}/tcp`
      );
      process.exit(1);
    }
    throw err;
  });
}

if (require.main === module) {
  void start().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}

export default app;
