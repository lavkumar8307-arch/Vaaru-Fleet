import { Router } from "express";
import { requireAuth } from "../services/auth.service.js";
import { getStore } from "../data/store.js";

const router = Router();

// GET / : checkpoints and pods (any signed-in role)
router.get("/", requireAuth, (_req, res, next) => {
  try {
    const store = getStore();
    const checkpoints = [...store.locations.values()].filter(
      (location) => location.type === "checkpoint",
    );
    const pods = [...store.pods.values()];

    res.json({ checkpoints, pods });
  } catch (err) {
    next(err);
  }
});

export default router;

