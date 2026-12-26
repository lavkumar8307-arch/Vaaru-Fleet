import { Router } from "express";
import { requireAuth, requireRole } from "../services/auth.service.js";
import { getStore, listVehicles, getVehicle, updateVehicle } from "../data/store.js";
import { predictedRangeKm } from "../services/range.service.js";
import type { Vehicle, VehicleStatus } from "../models/types.js";

// The POST "/qr/verify" route is left out for now: qr.service.ts is built in Step 1.11.
// Add it (requireAuth, requireRole("driver"), calling verifyQrCode) once that file exists.

const router = Router();

const STANDARD_SPEED_KMH = 40;
const STANDARD_TEMPERATURE_C = 20;

const VALID_STATUSES: VehicleStatus[] = [
  "ready",
  "charging",
  "maintenance",
  "working",
  "resting",
];

function isVehicleStatus(value: unknown): value is VehicleStatus {
  return typeof value === "string" && (VALID_STATUSES as string[]).includes(value);
}

function withPredictedRange(vehicle: Vehicle) {
  const model = getStore().models.get(vehicle.model);
  if (!model) {
    return { ...vehicle, predictedRangeKm: null };
  }

  const result = predictedRangeKm({
    capacityKwh: model.batteryCapacityKwh,
    soh: vehicle.soh,
    chargePercent: vehicle.batteryLevel,
    weightKg: vehicle.weightKg,
    temperatureC: STANDARD_TEMPERATURE_C,
    speedKmh: STANDARD_SPEED_KMH,
  });

  return { ...vehicle, predictedRangeKm: result.rangeKm };
}

// GET / : all vehicles with predicted range (admin only)
router.get("/", requireAuth, requireRole("admin"), (_req, res, next) => {
  try {
    const vehicles = listVehicles().map(withPredictedRange);
    res.json(vehicles);
  } catch (err) {
    next(err);
  }
});

// GET /:id : one vehicle (admin or driver)
router.get("/:id", requireAuth, requireRole("admin", "driver"), (req, res, next) => {
  try {
    const vehicle = getVehicle(req.params.id);
    if (!vehicle) {
      res.status(404).json({
        error: {
          code: "VEHICLE_NOT_FOUND",
          message: `No vehicle with ID ${req.params.id}`,
        },
      });
      return;
    }
    res.json(vehicle);
  } catch (err) {
    next(err);
  }
});

// PATCH /:id/status : change vehicle status (admin only)
router.patch("/:id/status", requireAuth, requireRole("admin"), (req, res, next) => {
  try {
    const status: unknown = req.body?.status;

    if (!isVehicleStatus(status)) {
      res.status(400).json({
        error: {
          code: "INVALID_STATUS",
          message: `Status must be one of: ${VALID_STATUSES.join(", ")}`,
        },
      });
      return;
    }

    const updated = updateVehicle(req.params.id, { status });
    if (!updated) {
      res.status(404).json({
        error: {
          code: "VEHICLE_NOT_FOUND",
          message: `No vehicle with ID ${req.params.id}`,
        },
      });
      return;
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;

