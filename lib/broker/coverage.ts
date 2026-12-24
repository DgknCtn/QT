/** The stretch of time a broker file has rows for. */
export function coverage(rows: readonly { time: Date }[]): { coveredFrom?: string; coveredUntil?: string } {
  if (rows.length === 0) return {};
  let from = Infinity;
  let until = -Infinity;
  for (const { time } of rows) {
    from = Math.min(from, time.getTime());
    until = Math.max(until, time.getTime());
  }
  return { coveredFrom: new Date(from).toISOString(), coveredUntil: new Date(until).toISOString() };
}
