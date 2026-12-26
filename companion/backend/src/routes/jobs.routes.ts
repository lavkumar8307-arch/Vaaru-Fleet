import { Router } from "express";
import { requireAuth, requireRole } from "../services/auth.service.js";
import { getStore, getVehicle } from "../data/store.js";
import { decideJob } from "../services/decision.service.js";
import { buildGraph } from "../services/routing.service.js";
import { matchDriver } from "../services/matching.service.js";
import { payForJob } from "../services/pay.service.js";
import type { Job } from "../models/types.js";

const router = Router();

// TODO: replace these prototype defaults with real speed and temperature from the simulation state.
const DEFAULT_SPEED_KMH = 40;
const DEFAULT_TEMPERATURE_C = 20;

// GET / : all jobs (admin only)
router.get("/", requireAuth, requireRole("admin"), (_req, res, next) => {
  try {
    res.json([...getStore().jobs.values()]);
  } catch (err) {
    next(err);
  }
});

// GET /:id/decision : decision for the job's assigned vehicle (admin or driver)
router.get(
  "/:id/decision",
  requireAuth,
  requireRole("admin", "driver"),
  (req, res, next) => {
    try {
      const store = getStore();
      const job = store.jobs.get(req.params.id);
      if (!job) {
        res.status(404).json({
          error: {
            code: "JOB_NOT_FOUND",
            message: `No job with ID ${req.params.id}`,
          },
        });
        return;
      }

      const vehicle = job.assignedVehicleId
        ? getVehicle(job.assignedVehicleId)
        : undefined;
      if (!vehicle) {
        res.status(404).json({
          error: {
            code: "VEHICLE_NOT_FOUND",
            message: `Job ${job.id} has no assigned vehicle`,
          },
        });
        return;
      }

      const model = store.models.get(vehicle.model);
      if (!model) {
        res.status(404).json({
          error: {
            code: "MODEL_NOT_FOUND",
            message: `No model named ${vehicle.model}`,
          },
        });
        return;
      }

      const locations = [...store.locations.values()];
      const decision = decideJob({
        job,
        vehicle,
        model,
        locations,
        graph: buildGraph(locations),
        pods: [...store.pods.values()],
        speedKmh: DEFAULT_SPEED_KMH,
        temperatureC: DEFAULT_TEMPERATURE_C,
      });

      res.json(decision);
    } catch (err) {
      next(err);
    }
  },
);

// POST /allocate : assign drivers and vehicles to unassigned jobs (admin only)
// NOTE: the store writes below (decisions, jobs) are inline for the prototype.
// They should move into an allocation service so routes do not mutate the store.
router.post("/allocate", requireAuth, requireRole("admin"), (_req, res, next) => {
  try {
    const store = getStore();
    const locations = [...store.locations.values()];
    const pods = [...store.pods.values()];
    const graph = buildGraph(locations);
    const drivers = [...store.drivers.values()];
    const vehicles = [...store.vehicles.values()];
    const jobs = [...store.jobs.values()];

    const busyDriverIds = new Set<string>();
    const busyVehicleIds = new Set<string>();
    for (const job of jobs) {
      if (job.assignedDriverId) busyDriverIds.add(job.assignedDriverId);
      if (job.assignedVehicleId) busyVehicleIds.add(job.assignedVehicleId);
    }

    const allocated: Array<{
      jobId: string;
      driverId: string;
      vehicleId: string;
      reason: string;
      pay: ReturnType<typeof payForJob>;
    }> = [];
    const rejected: Array<{ jobId: string; reason: string }> = [];

    for (const job of jobs) {
      if (job.assignedDriverId !== null) continue;

      const driver = matchDriver(job, drivers, busyDriverIds);
      if (!driver) {
        rejected.push({ jobId: job.id, reason: "No eligible driver available" });
        continue;
      }

      const vehicle = vehicles.find(
        (v) => v.status === "ready" && !busyVehicleIds.has(v.id),
      );
      if (!vehicle) {
        rejected.push({ jobId: job.id, reason: "No ready vehicle available" });
        continue;
      }

      const model = store.models.get(vehicle.model);
      if (!model) {
        rejected.push({ jobId: job.id, reason: "Vehicle model not found" });
        continue;
      }

      const decision = decideJob({
        job,
        vehicle,
        model,
        locations,
        graph,
        pods,
        speedKmh: DEFAULT_SPEED_KMH,
        temperatureC: DEFAULT_TEMPERATURE_C,
      });
      store.decisions.set(job.id, decision);

      if (decision.outcome !== "ACCEPT") {
        rejected.push({ jobId: job.id, reason: decision.reason });
        continue;
      }

      const updated: Job = {
        ...job,
        assignedDriverId: driver.id,
        assignedVehicleId: vehicle.id,
        status: "allocated",
        decisionId: job.id,
      };
      store.jobs.set(job.id, updated);

      busyDriverIds.add(driver.id);
      busyVehicleIds.add(vehicle.id);

      allocated.push({
        jobId: job.id,
        driverId: driver.id,
        vehicleId: vehicle.id,
        reason: decision.reason,
        pay: payForJob(updated),
      });
    }

    res.json({ allocated, rejected });
  } catch (err) {
    next(err);
  }
});

export default router;


