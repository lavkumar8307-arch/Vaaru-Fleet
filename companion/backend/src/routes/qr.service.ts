import { getStore } from "../data/store.js";
import type { Vehicle } from "../models/types.js";

// Auto scan in the frontend picks the matching code. This check confirms the vehicle is correct and usable.
export function verifyQrCode(code: string):
  | { ok: true; vehicle: Vehicle; welcome: string }
  | { ok: false; error: { code: string; message: string } } {
  const trimmed = code.trim();

  if (trimmed === "") {
    return {
      ok: false,
      error: { code: "INVALID_QR", message: "QR code is empty" },
    };
  }

  const vehicle = getStore().vehicles.get(trimmed);
  if (!vehicle) {
    return {
      ok: false,
      error: { code: "UNKNOWN_VEHICLE", message: "No vehicle matches this QR code" },
    };
  }

  if (vehicle.status === "maintenance") {
    return {
      ok: false,
      error: {
        code: "VEHICLE_IN_MAINTENANCE",
        message: "This vehicle is in maintenance and cannot be used",
      },
    };
  }

  return {
    ok: true,
    vehicle,
    welcome: "Welcome, " + vehicle.model + ". Let's go.",
  };
}

