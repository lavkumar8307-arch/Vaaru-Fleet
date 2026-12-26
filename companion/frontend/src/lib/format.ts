/** Formats a number as a percentage with one decimal place, for example "64.2%". */
export function formatPercent(n: number): string {
  return `${n.toFixed(1)}%`;
}

/** Formats a number as rupees with no decimals, for example "₹1,250". */
export function formatCurrency(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

/** Formats a distance with one decimal place, for example "141.2 km". */
export function formatKm(n: number): string {
  return `${n.toFixed(1)} km`;
}

/** Formats a number of minutes, for example "22 min". */
export function formatMinutes(n: number): string {
  return `${n} min`;
}