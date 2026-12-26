import { Router, Request, Response } from "express";
import { addClient, removeClient } from "../services/stream.service.js";
import { parseToken } from "../services/auth.service.js";

const router = Router();

// GET / : live event stream (token passed in the query string, since EventSource cannot set headers)
router.get("/", (req: Request, res: Response) => {
  const token = typeof req.query.token === "string" ? req.query.token : undefined;
  const role = token ? parseToken(token) : null;

  if (!role) {
    res.status(401).json({
      error: { code: "UNAUTHORIZED", message: "Missing or invalid token" },
    });
    return;
  }

  const id = addClient(res, role);

  req.on("close", () => {
    removeClient(id);
  });
});

export default router;

