import { config } from "../config/config.js";
import type { Driver, DriverLevel } from "../models/types.js";

const LEVELS_IN_ORDER: DriverLevel[] = [
  "Beginner",
  "Novice",
  "Regular",
  "Pro",
  "Expert",
  "Grandmaster",
];

function roundTo1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Returns the customer score on a 0 to 100 scale: each 0 to 5 rating is
 * converted to 0 to 100, averaged, and rounded to 1 decimal place.
 */
export function customerScore(ratings: {
  politeness: number;
  parcelCare: number;
  punctuality: number;
}): number {
  const scaled = [
    ratings.politeness * 20,
    ratings.parcelCare * 20,
    ratings.punctuality * 20,
  ];
  const average = scaled.reduce((sum, v) => sum + v, 0) / scaled.length;
  return roundTo1(average);
}

/**
 * Returns the company score on a 0 to 100 scale: the average of on-time rate,
 * incident-free rate, and a delivery speed score, rounded to 1 decimal place.
 *
 * PLACEHOLDER TODO - agree the delivery speed scale with the team
 */
export function companyScore(records: {
  avgDeliveryMinutes: number;
  onTimeRate: number;
  incidentFreeRate: number;
}): number {
  const onTime = records.onTimeRate * 100;
  const incidentFree = records.incidentFreeRate * 100;
  const deliverySpeed = Math.max(0, 100 - records.avgDeliveryMinutes);
  const average = (onTime + incidentFree + deliverySpeed) / 3;
  return roundTo1(average);
}

/**
 * Returns the overall driver score on a 0 to 100 scale, combining customer and
 * company scores using the configured weights, clamped and rounded to 1 decimal place.
 */
export function driverScore(
  driver: Pick<Driver, "customerRatings" | "companyRecords">,
): number {
  const combined =
    config.driverScore.weights.customer * customerScore(driver.customerRatings) +
    config.driverScore.weights.company * companyScore(driver.companyRecords);
  const clamped = Math.min(Math.max(combined, 0), 100);
  return roundTo1(clamped);
}

/**
 * Returns the highest driver level whose threshold is less than or equal to the score.
 * Levels are checked from highest to lowest.
 */
export function levelFor(score: number): DriverLevel {
  const thresholds = config.driverScore.levelThresholds;
  for (let i = LEVELS_IN_ORDER.length - 1; i >= 0; i--) {
    const level = LEVELS_IN_ORDER[i];
    if (score >= thresholds[level]) {
      return level;
    }
  }
  return LEVELS_IN_ORDER[0];
}

