import { useMe } from "../../api/queries";
import { formatCurrency } from "../../lib/format";
import type { DriverLevel } from "../../types/models";

// TODO: replace with the thresholds from the backend config once they are agreed.
// These are placeholders that match config.driverScore.levelThresholds.
const LEVEL_ORDER: DriverLevel[] = [
  "Beginner",
  "Novice",
  "Regular",
  "Pro",
  "Expert",
  "Grandmaster",
];

const LEVEL_THRESHOLDS: Record<DriverLevel, number> = {
  Beginner: 0,
  Novice: 20,
  Regular: 40,
  Pro: 60,
  Expert: 75,
  Grandmaster: 90,
};

/**
 * Returns progress (0 to 100) from the current level's threshold to the next level's.
 * The top level is always 100.
 */
function progressToNextLevel(level: DriverLevel, score: number): {
  percent: number;
  nextLevel: DriverLevel | null;
} {
  const index = LEVEL_ORDER.indexOf(level);
  const nextLevel = LEVEL_ORDER[index + 1] ?? null;

  if (nextLevel === null) {
    return { percent: 100, nextLevel: null };
  }

  const start = LEVEL_THRESHOLDS[level];
  const end = LEVEL_THRESHOLDS[nextLevel];
  const raw = ((score - start) / (end - start)) * 100;
  return { percent: Math.min(Math.max(raw, 0), 100), nextLevel };
}

export function Earnings() {
  const me = useMe();

  if (me.isLoading) {
    return <p className="text-muted">Loading your earnings...</p>;
  }
  if (me.isError || !me.data) {
    return <p className="text-risk">Could not load your earnings.</p>;
  }

  const { name, level, score, earnings } = me.data;
  const { percent, nextLevel } = progressToNextLevel(level, score);

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-col gap-1">
        <span className="text-sm text-muted">{name}</span>
        <span className="text-sm text-muted">You will receive</span>
        <span className="text-3xl font-semibold">{formatCurrency(earnings)}</span>
      </div>

      <div className="card flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center rounded-full border border-safe px-2.5 py-0.5 text-xs font-medium text-safe">
            {level}
          </span>
          <span className="text-sm text-muted">Score {score.toFixed(1)}</span>
        </div>

        <div className="h-3 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full bg-safe"
            style={{ width: `${percent}%` }}
            role="progressbar"
            aria-valuenow={Math.round(percent)}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>

        <span className="text-sm text-muted">
          {nextLevel
            ? `${Math.round(percent)}% of the way to ${nextLevel}`
            : "Top level reached"}
        </span>
      </div>
    </div>
  );
}


