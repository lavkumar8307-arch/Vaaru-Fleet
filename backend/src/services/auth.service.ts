// PROTOTYPE ONLY: demo accounts and placeholder tokens. These tokens are not secure and must not be used in production.

import type { Request, Response, NextFunction } from "express";
import type { Role } from "../models/types.js";

const DEMO_ROLES: Role[] = ["driver", "customer", "admin"];

export function issueDemoToken(role: Role): string {
  return `demo-${role}`;
}

export function parseToken(token: string): Role | null {
  for (const role of DEMO_ROLES) {
    if (token === issueDemoToken(role)) {
      return role;
    }
  }
  return null;
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  const match = header?.match(/^Bearer (.+)$/);
  const role = match ? parseToken(match[1]) : null;

  if (!role) {
    res.status(401).json({
      error: { code: "UNAUTHORIZED", message: "Missing or invalid token" },
    });
    return;
  }

  res.locals.role = role;
  next();
}

export function requireRole(
  ...allowed: Role[]
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    const role = res.locals.role as Role | undefined;

    if (!role) {
      res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid token" },
      });
      return;
    }

    if (!allowed.includes(role)) {
      res.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: "This account cannot perform this action",
        },
      });
      return;
    }

    next();
  };
}

