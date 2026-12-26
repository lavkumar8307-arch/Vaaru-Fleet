import type { Driver, DriverLevel, Job, JobDifficulty } from "../models/types.js";

const LEVEL_ORDER: DriverLevel[] = [
  "Beginner",
  "Novice",
  "Regular",
  "Pro",
  "Expert",
  "Grandmaster",
];

// PLACEHOLDER TODO - agree minimum levels with the team
const MIN_LEVEL_FOR_DIFFICULTY: Record<JobDifficulty, DriverLevel> = {
  steady: "Beginner",
  mixed: "Regular",
  "high-priority": "Pro",
};

/**
 * Returns the best-fit driver for a job, or null if none is eligible.
 *
 * Rules:
 * 1. Drivers already on a job (in busyDriverIds) are excluded.
 * 2. Drivers below the minimum level for the job's difficulty are excluded.
 * 3. Of the remaining drivers, the one with the highest score is chosen.
 * 4. Ties on score go to the driver whose id comes first alphabetically.
 */
export function matchDriver(
  job: Pick<Job, "difficulty">,
  drivers: Driver[],
  busyDriverIds: Set<string>,
): Driver | null {
  const minIndex = LEVEL_ORDER.indexOf(MIN_LEVEL_FOR_DIFFICULTY[job.difficulty]);

  const eligible = drivers.filter(
    (driver) =>
      !busyDriverIds.has(driver.id) &&
      LEVEL_ORDER.indexOf(driver.level) >= minIndex,
  );

  if (eligible.length === 0) {
    return null;
  }

  eligible.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  return eligible[0];
}

