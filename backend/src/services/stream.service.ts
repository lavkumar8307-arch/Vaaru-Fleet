import type { Response } from "express";
import { randomUUID } from "node:crypto";
import { config } from "../config/config.js";
import type { Role } from "../models/types.js";

const clients = new Map<string, { res: Response; role: Role }>();
let heartbeatStarted = false;

function writeEvent(res: Response, event: { type: string; data: unknown }): void {
  res.write(`event: ${event.type}\n`);
  res.write(`data: ${JSON.stringify(event.data)}\n\n`);
}

/**
 * Registers a new SSE client, sends the connected event, and returns its ID.
 */
export function addClient(res: Response, role: Role): string {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const id = randomUUID();
  clients.set(id, { res, role });

  writeEvent(res, { type: "connected", data: { role } });
  return id;
}

/**
 * Removes a client from the list of connected clients.
 */
export function removeClient(id: string): void {
  clients.delete(id);
}

/**
 * Sends an event to every connected client.
 */
export function broadcast(event: { type: string; data: unknown }): void {
  for (const { res } of clients.values()) {
    writeEvent(res, event);
  }
}

/**
 * Sends a comment line to every client at the configured interval so that
 * idle connections stay open. Starts only once.
 */
export function startHeartbeat(): void {
  if (heartbeatStarted) {
    return;
  }
  heartbeatStarted = true;

  setInterval(() => {
    for (const { res } of clients.values()) {
      res.write(": ping\n\n");
    }
  }, config.sse.heartbeatSeconds * 1000);
}

// Start the heartbeat once when this module loads.
startHeartbeat();

