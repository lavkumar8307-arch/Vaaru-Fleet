import { config } from "../config/config.js";
import type { Job } from "../models/types.js";

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Returns what a job pays in total, the company's share, and the driver's pay.
 *
 * The company share is a placeholder percentage, to be agreed later with the team.
 */
export function payForJob(job: Pick<Job, "distanceKm" | "difficulty">): {
  totalPay: number;
  companyShare: number;
  driverPay: number;
} {
  const basePay = config.jobPay.basePay;
  const distancePay = config.jobPay.distanceBonusPerKm * job.distanceKm;
  const priorityPay =
    job.difficulty === "high-priority" ? config.jobPay.priorityBonus : 0;

  const totalPay = roundTo2(basePay + distancePay + priorityPay);
  const companyShare = roundTo2(
    (totalPay * config.payout.companySharePercent) / 100,
  );
  const driverPay = roundTo2(totalPay - companyShare);

  return { totalPay, companyShare, driverPay };
}

