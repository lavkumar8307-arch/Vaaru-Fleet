import { Router } from "express";
import { requireAuth, requireRole } from "../services/auth.service.js";
import { listMessages, postMessage } from "../services/chat.service.js";
import type { Role } from "../models/types.js";

const router = Router();

// PROTOTYPE: the role is used as the user ID, since demo tokens do not identify individual users.
// Real identity comes later.

// GET /:id/messages : messages for a job (driver or customer)
router.get("/:id/messages", requireAuth, requireRole("driver", "customer"), (req, res) => {
  const role = res.locals.role as Role;
  const userId = role;

  const messages = listMessages(req.params.id, role, userId);
  if (messages === null) {
    res.status(403).json({
      error: { code: "FORBIDDEN", message: "You are not part of this job" },
    });
    return;
  }

  res.status(200).json(messages);
});

// POST /:id/messages : post a message on a job (driver or customer)
router.post("/:id/messages", requireAuth, requireRole("driver", "customer"), (req, res) => {
  const role = res.locals.role as Role;
  const userId = role;
  const text = typeof req.body?.text === "string" ? req.body.text : "";

  const result = postMessage({ jobId: req.params.id, role, userId, text });

  if ("error" in result) {
    const status = result.error.code === "FORBIDDEN" ? 403 : 400;
    res.status(status).json({ error: result.error });
    return;
  }

  res.status(201).json(result);
});

export default router;

