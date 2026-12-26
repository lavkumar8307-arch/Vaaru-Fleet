import { Router } from "express";
import { issueDemoToken } from "../services/auth.service.js";
import type { Role } from "../models/types.js";

const router = Router();

const DEMO_ROLES: Role[] = ["driver", "customer", "admin"];

function isDemoRole(value: string): value is Role {
  return (DEMO_ROLES as string[]).includes(value);
}

router.post("/demo/:role", (req, res) => {
  const role = req.params.role;

  if (!isDemoRole(role)) {
    res.status(404).json({
      error: { code: "UNKNOWN_ROLE", message: "Unknown demo role" },
    });
    return;
  }

  res.status(200).json({ token: issueDemoToken(role), role });
});

export default router;