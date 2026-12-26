import { Router } from "express";
import authRouter from "./auth.routes.js";
import vehiclesRouter from "./vehicles.routes.js";
import driversRouter from "./drivers.routes.js";
import locationsRouter from "./locations.routes.js";
import jobsRouter from "./jobs.routes.js";
import routesRouter from "./routes.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "vaaru-fleet-backend" });
});

router.use("/auth", authRouter);
router.use("/vehicles", vehiclesRouter);
router.use("/drivers", driversRouter);
router.use("/locations", locationsRouter);
router.use("/jobs", jobsRouter);
router.use("/routes", routesRouter);

// Batch B routers (chat, customer, alerts, sim, stream) are added later.

export default router;

