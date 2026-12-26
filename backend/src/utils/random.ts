export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function weightedPick<T>(
  options: T[],
  weights: number[],
  rng: () => number,
): T {
  if (options.length !== weights.length) {
    throw new Error(
      `weightedPick: options (${options.length}) and weights (${weights.length}) differ in length`,
    );
  }

  const total = weights.reduce((sum, w) => sum + w, 0);
  if (total === 0) {
    throw new Error("weightedPick: weights sum to 0");
  }

  let r = rng() * total;
  for (let i = 0; i < options.length; i++) {
    r -= weights[i];
    if (r < 0) {
      return options[i];
    }
  }
  return options[options.length - 1];
}

export function rangeInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

