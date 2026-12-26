import { Router } from "express";
import { requireAuth, requireRole } from "../services/auth.service.js";
import { getDriver, listDrivers } from "../data/store.js";

const router = Router();

// GET / : all drivers (admin only)
router.get("/", requireAuth, requireRole("admin"), (_req, res, next) => {
  try {
    res.json(listDrivers());
  } catch (err) {
    next(err);
  }
});

// GET /me : signed-in driver's profile (driver only)
// PROTOTYPE: real identity mapping from the signed-in account to a driver record
// comes later. For now, every driver token resolves to DRV-001.
router.get("/me", requireAuth, requireRole("driver"), (_req, res, next) => {
  try {
    const driverId = "DRV-001";
    const driver = getDriver(driverId);
    if (!driver) {
      res.status(404).json({
        error: {
          code: "DRIVER_NOT_FOUND",
          message: `No driver with ID ${driverId}`,
        },
      });
      return;
    }

    res.json({
      id: driver.id,
      name: driver.name,
      score: driver.score,
      level: driver.level,
      earnings: driver.earnings,
    });
  } catch (err) {
    next(err);
  }
});

export default router;

