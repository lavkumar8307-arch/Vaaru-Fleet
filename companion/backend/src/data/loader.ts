import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  DriverSchema,
  LocationSchema,
  PodSchema,
  VehicleModelSchema,
  VehicleSchema,
} from "../models/schemas.js";
import type {
  Driver,
  Location,
  Pod,
  Vehicle,
  VehicleModel,
} from "../models/types.js";

// Resolves to <backend root>/data, whether running from src/ or dist/.
const DATA_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "data",
);

async function readJsonFile(fileName: string): Promise<unknown> {
  const filePath = path.join(DATA_DIR, fileName);

  let raw: string;
  try {
    raw = await readFile(filePath, "utf8");
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new Error(`Missing or unreadable ${fileName} (${filePath}): ${reason}`);
  }

  try {
    return JSON.parse(raw) as unknown;
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid JSON in ${fileName}: ${reason}`);
  }
}

async function loadArray<T>(fileName: string, schema: z.ZodType<T>): Promise<T[]> {
  const data = await readJsonFile(fileName);
  const result = z.array(schema).safeParse(data);

  if (!result.success) {
    const issue = result.error.issues[0];
    const where = issue.path.length > 0 ? issue.path.join(".") : "(root)";
    throw new Error(`Invalid ${fileName} at ${where}: ${issue.message}`);
  }

  return result.data;
}

export async function loadAllData(): Promise<{
  models: VehicleModel[];
  vehicles: Vehicle[];
  drivers: Driver[];
  locations: Location[];
  pods: Pod[];
  modelCoefficients: unknown;
}> {
  const [models, vehicles, drivers, locations, pods, modelCoefficients] =
    await Promise.all([
      loadArray("models.json", VehicleModelSchema),
      loadArray("vehicles.json", VehicleSchema),
      loadArray("drivers.json", DriverSchema),
      loadArray("locations.json", LocationSchema),
      loadArray("pods.json", PodSchema),
      readJsonFile("model-coefficients.json"),
    ]);

  return { models, vehicles, drivers, locations, pods, modelCoefficients };
}

