import { getToken, API_URL } from "../auth";
import vehiclesMock from "./mock/vehicles.json";
import driversMock from "./mock/drivers.json";
import locationsMock from "./mock/locations.json";
import jobsMock from "./mock/jobs.json";
import alertsMock from "./mock/alerts.json";

// Uses the API_URL from auth.ts, which already includes the /api prefix the backend mounts under.
// Set VITE_API_URL to override it.
const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

type Method = "GET" | "POST" | "PATCH";

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

// Mock data keyed by path. Paths with query strings are matched on the part before "?".
const MOCK_DATA: Record<string, unknown> = {
  "/vehicles": vehiclesMock,
  "/drivers": driversMock,
  "/locations": locationsMock,
  "/jobs": jobsMock,
  "/alerts": alertsMock,
};

function mockResponse<T>(path: string): T {
  const key = path.split("?")[0];
  if (!(key in MOCK_DATA)) {
    throw new ApiError(`No mock data exists for ${key}`, "NO_MOCK_DATA", 404);
  }
  return MOCK_DATA[key] as T;
}

/**
 * Runs the live request, or returns mock data when VITE_USE_MOCK is "true".
 */
export async function mockOrLive<T>(
  path: string,
  live: () => Promise<T>,
): Promise<T> {
  if (USE_MOCK) {
    return mockResponse<T>(path);
  }
  return live();
}

/**
 * Calls the backend with the stored token. Throws an ApiError carrying the
 * backend's error message and code when the response is not ok.
 */
export async function apiFetch<T>(
  path: string,
  options: { method?: Method; body?: unknown } = {},
): Promise<T> {
  if (USE_MOCK) {
    return mockResponse<T>(path);
  }

  const { method = "GET", body } = options;
  const headers: Record<string, string> = {};

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let message = response.statusText || "Request failed";
    let code = "REQUEST_FAILED";

    try {
      const data = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
      if (data.error?.message) message = data.error.message;
      if (data.error?.code) code = data.error.code;
    } catch {
      // Body was not JSON. Keep the status text as the message.
    }

    throw new ApiError(message, code, response.status);
  }

  return (await response.json()) as T;
}

