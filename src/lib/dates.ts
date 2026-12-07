// Midnight at the start of the day that contains this moment
export function startOfDay(timestamp: number): number {
  const d = new Date(timestamp);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// The start of each of the last `n` days, oldest first. The last item is today.
export function lastDays(n: number): number[] {
  const today = startOfDay(Date.now());
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (n - 1 - i));
    return d.getTime();
  });
}
