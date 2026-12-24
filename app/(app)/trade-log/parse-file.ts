import type { BrokerSource, ParseResult } from "@/lib/broker/parsed-row";
import { parseTradovateCsv } from "./parse-tradovate";
import { parseBinanceFuturesCsv } from "./parse-binance-futures";
import { parseOkxCsv } from "./parse-okx";

/**
 * Reads a broker CSV. Runs in the browser, so a large file never has to fit in
 * a server action; the server validates the resulting rows again on import.
 *
 * `utcOffset` is the zone the user picked. Without it Binance falls back to
 * UTC+3, because its files do not say, and OKX reads it from the file.
 */
export function parseBrokerFile(csvText: string, source: BrokerSource, utcOffset?: number): ParseResult {
  switch (source) {
    case "BINANCE_FUTURES":
      return parseBinanceFuturesCsv(csvText, utcOffset ?? 3);
    case "OKX":
      return parseOkxCsv(csvText, utcOffset);
    default:
      return parseTradovateCsv(csvText);
  }
}
