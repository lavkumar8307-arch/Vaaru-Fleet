import { statusTone, toneClasses } from "../lib/colors";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${toneClasses(statusTone(status))}`}>
      {status}
    </span>
  );
}

