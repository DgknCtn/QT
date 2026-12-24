import { createHash } from "crypto";
import type { BrokerSource } from "./sources";

/**
 * The key a position is stored under; importing it again finds the same key.
 *
 * Binance and OKX give every fill a permanent id. Tradovate does not, so its
 * parser describes the position instead, and that is hashed with the user id.
 */
export function storedRef(userId: string, row: { source: BrokerSource; externalRef: string }): string {
  if (row.source !== "TRADOVATE") return row.externalRef;
  return createHash("sha256").update(`${userId}|${row.externalRef}`).digest("hex");
}
