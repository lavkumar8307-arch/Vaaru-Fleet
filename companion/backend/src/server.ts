import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import apiRouter from "./routes/index.js";
import { initStore } from "./data/store.js";
import { setBroadcaster } from "./services/simulation.service.js";
import { broadcast } from "./services/stream.service.js";
import { logInfo, logError } from "./utils/logger.js";

const PORT = Number(process.env.PORT ?? 4000);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";

async function main(): Promise<void> {
  try {
    await initStore();
  } catch (err) {
    logError("Failed to initialise the data store", err);
    process.exit(1);
  }

  setBroadcaster(broadcast);

  const app = express();

  app.use(cors({ origin: CORS_ORIGIN }));
  app.use(express.json());
  app.use("/api", apiRouter);

  app.use("/api", (req: Request, res: Response) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: `No route for ${req.method} ${req.originalUrl}`,
      },
    });
  });

  app.use(
    (
      err: unknown,
      _req: Request,
      res: Response,
      _next: NextFunction,
    ): void => {
      const e = (err ?? {}) as {
        status?: unknown;
        code?: unknown;
        message?: unknown;
      };

      const status =
        typeof e.status === "number" && e.status >= 400 && e.status <= 599
          ? e.status
          : 500;
      const code = typeof e.code === "string" ? e.code : "INTERNAL_ERROR";

      let message: string;
      if (status === 500) {
        message = "Something went wrong";
        logError("Unhandled error", err);
      } else {
        message = typeof e.message === "string" ? e.message : "Request failed";
      }

      res.status(status).json({ error: { code, message } });
    },
  );

  app.listen(PORT, () => {
    logInfo(`Vaaru Fleet backend running at http://localhost:${PORT}`);
  });
}

main();

