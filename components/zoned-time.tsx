"use client";

import { MARKET_TIME_ZONE } from "@/lib/time/trading-day";
import { formatInZone } from "@/lib/time/format";
import { useClockTz } from "./market-clock/clock-tz-context";

/** A clock time in the zone picked with the ET/TR switch, always labelled. */
export function ZonedTime({ at, pattern = "HH:mm" }: { at: Date | string; pattern?: string }) {
  const { displayTz } = useClockTz();
  const zone = displayTz === "TR" ? "Europe/Istanbul" : MARKET_TIME_ZONE;
  return <>{formatInZone(at, zone, pattern)} {displayTz}</>;
}
