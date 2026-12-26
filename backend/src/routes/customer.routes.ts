import { Router } from "express";
import { requireAuth, requireRole } from "../services/auth.service.js";
import { getStore } from "../data/store.js";
import { payForJob } from "../services/pay.service.js";
import { getVehiclePosition } from "../services/simulation.service.js";
import { haversineKm } from "../services/routing.service.js";

const router = Router();

// TODO: replace with the average speed from config once one is defined.
const AVERAGE_SPEED_KMH = 40;

// GET /tracking : live tracking for the customer's active job (customer only)
router.get("/tracking", requireAuth, requireRole("customer"), (_req, res, next) => {
  try {
    const store = getStore();

    // TODO: link customers to their own jobs in the data files
    const job = [...store.jobs.values()].find((j) => j.status === "allocated");
    if (!job) {
      res.status(404).json({
        error: { code: "NO_ACTIVE_JOB", message: "No active job for this customer" },
      });
      return;
    }

    const vehicle = job.assignedVehicleId
      ? store.vehicles.get(job.assignedVehicleId)
      : undefined;
    const driver = job.assignedDriverId
      ? store.drivers.get(job.assignedDriverId)
      : undefined;

    if (!vehicle || !driver) {
      res.status(404).json({
        error: {
          code: "NO_ACTIVE_JOB",
          message: "Active job has no assigned vehicle or driver",
        },
      });
      return;
    }

    const currentLocationId = getVehiclePosition(vehicle.id) ?? job.pickupId;
    const currentLocation = store.locations.get(currentLocationId);
    const dropoff = store.locations.get(job.dropoffId);

    if (!currentLocation || !dropoff) {
      res.status(404).json({
        error: {
          code: "LOCATION_NOT_FOUND",
          message: "Current or drop-off location is not in the store",
        },
      });
      return;
    }

    const distanceKm = haversineKm(currentLocation, dropoff);
    const etaMinutes = Math.round((distanceKm / AVERAGE_SPEED_KMH) * 60);
    const cost = payForJob(job).totalPay;

    res.status(200).json({
      jobId: job.id,
      status: job.status,
      vehicleId: vehicle.id,
      vehicleModel: vehicle.model,
      driverId: driver.id,
      driverName: driver.name,
      currentLocationId,
      dropoffId: job.dropoffId,
      etaMinutes,
      cost,
    });
  } catch (err) {
    next(err);
  }
});

export default router;