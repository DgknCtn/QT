import type { BrokerSource, ParseResult } from "@/lib/broker/parsed-row";
import { parseTradovateCsv } from "./parse-tradovate";
import { parseBinanceFuturesCsv } from "./parse-binance-futures";
import { parseOkxCsv } from "./parse-okx";

/**
 * Reads a broker CSV. Runs in the browser, so a large file never has to fit in
 * a server action; the server validates the resulting rows again on import.
 *
 * `zone` is what the user picked: a UTC offset for Binance and OKX, an IANA
 * name for Tradovate, whose times follow daylight saving. Without it Binance falls back to
 * UTC+3, because its files do not say, and OKX reads it from the file.
 */
export function parseBrokerFile(csvText: string, source: BrokerSource, zone?: number | string): ParseResult {
  const offset = typeof zone === "number" ? zone : undefined;
  switch (source) {
    case "BINANCE_FUTURES":
      return parseBinanceFuturesCsv(csvText, offset ?? 3);
    case "OKX":
      return parseOkxCsv(csvText, offset);
    default:
      return parseTradovateCsv(csvText, typeof zone === "string" ? zone : undefined);
  }
}
