import { formatUsd } from "@/lib/money";

/** A result in dollars: green only above zero, red only below. */
export function Money({ value, decimals = 2 }: { value: number | null; decimals?: number }) {
  const color = !value ? "var(--color-text-secondary)" : value > 0 ? "var(--color-success)" : "var(--color-danger)";
  return <span style={{ color }}>{formatUsd(value, { decimals, signed: true })}</span>;
}
