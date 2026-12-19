/** C(n, k) as an exact integer. */
export function combBig(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  const kk = Math.min(k, n - k);
  let r = 1n;
  for (let i = 1; i <= kk; i++) r = (r * BigInt(n - kk + i)) / BigInt(i);
  return r;
}

/** C(n, k) as a number (only for values that fit a double). */
export function comb(n: number, k: number): number {
  const v = combBig(n, k);
  if (v > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError(`C(${n},${k}) does not fit a number`);
  return Number(v);
}

/** All k-combinations of `items`, in lexicographic order of index. */
export function* combos<T>(items: readonly T[], k: number): Generator<T[]> {
  if (k === 0) {
    yield [];
    return;
  }
  if (k < 0 || k > items.length) return;
  const idx = Array.from({ length: k }, (_, i) => i);
  for (;;) {
    yield idx.map((i) => items[i]);
    let p = k - 1;
    while (p >= 0 && idx[p] === items.length - k + p) p--;
    if (p < 0) return;
    idx[p]++;
    for (let j = p + 1; j < k; j++) idx[j] = idx[j - 1] + 1;
  }
}

/** Cartesian product of the given lists. */
export function* cartesian<T>(lists: readonly (readonly T[])[]): Generator<T[]> {
  if (lists.length === 0) {
    yield [];
    return;
  }
  const idx = lists.map(() => 0);
  for (;;) {
    yield lists.map((l, i) => l[idx[i]]);
    let p = lists.length - 1;
    while (p >= 0 && idx[p] === lists[p].length - 1) p--;
    if (p < 0) return;
    idx[p]++;
    for (let j = p + 1; j < lists.length; j++) idx[j] = 0;
  }
}
