import { Router } from "express";
import { requireAuth, requireRole } from "../services/auth.service.js";
import { getStore, getVehicle } from "../data/store.js";
import {
  buildGraph,
  shortestPath,
  planWithCharging,
} from "../services/routing.service.js";

const router = Router();

// TODO: replace these prototype defaults with real speed and temperature from the simulation state.
const DEFAULT_SPEED_KMH = 40;
const DEFAULT_TEMPERATURE_C = 20;

// POST /plan : plan a route with charging stops for a vehicle (admin or driver)
router.post(
  "/plan",
  requireAuth,
  requireRole("admin", "driver"),
  (req, res, next) => {
    try {
      const { fromId, toId, vehicleId } = req.body ?? {};

      if (
        typeof fromId !== "string" ||
        typeof toId !== "string" ||
        typeof vehicleId !== "string" ||
        !fromId ||
        !toId ||
        !vehicleId
      ) {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Body must include fromId, toId and vehicleId",
          },
        });
        return;
      }

      const store = getStore();

      const vehicle = getVehicle(vehicleId);
      if (!vehicle) {
        res.status(404).json({
          error: {
            code: "VEHICLE_NOT_FOUND",
            message: `No vehicle with ID ${vehicleId}`,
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

      const locationsById = store.locations;
      if (!locationsById.has(fromId) || !locationsById.has(toId)) {
        res.status(404).json({
          error: {
            code: "LOCATION_NOT_FOUND",
            message: "fromId or toId does not match a known location",
          },
        });
        return;
      }

      const graph = buildGraph([...locationsById.values()]);
      const route = shortestPath(graph, fromId, toId);
      if (route === null) {
        res.status(422).json({
          error: {
            code: "NO_ROUTE",
            message: `No route found from ${fromId} to ${toId}`,
          },
        });
        return;
      }

      const plan = planWithCharging({
        path: route.path,
        locationsById,
        pods: [...store.pods.values()],
        startChargePercent: vehicle.batteryLevel,
        capacityKwh: model.batteryCapacityKwh,
        soh: vehicle.soh,
        weightKg: vehicle.weightKg,
        temperatureC: DEFAULT_TEMPERATURE_C,
        speedKmh: DEFAULT_SPEED_KMH,
      });

      res.json({
        path: plan.path,
        chargingStops: plan.chargingStops,
        reachable: plan.reachable,
        arrivalChargePercent: plan.arrivalChargePercent,
      });
    } catch (err) {
      next(err);
    }
  },
);

export default router;

