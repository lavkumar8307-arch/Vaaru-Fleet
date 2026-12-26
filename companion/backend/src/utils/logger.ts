function formatLine(level: string, message: string, data?: unknown): string {
  const timestamp = new Date().toISOString();
  const base = `${timestamp} [${level}] ${message}`;
  return data === undefined ? base : `${base} ${JSON.stringify(data)}`;
}

export function logInfo(message: string, data?: unknown): void {
  console.log(formatLine("INFO", message, data));
}

export function logWarn(message: string, data?: unknown): void {
  console.warn(formatLine("WARN", message, data));
}

export function logError(message: string, data?: unknown): void {
  console.error(formatLine("ERROR", message, data));
}

export function logDecision(
  jobId: string,
  outcome: "ACCEPT" | "REJECT",
  reason: string,
): void {
  console.log(`[DECISION] job=${jobId} outcome=${outcome} reason="${reason}"`);
}

