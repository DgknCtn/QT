"use client";

import { createContext, useContext, useCallback, useMemo, type ReactNode } from "react";
import type { ClockMarket } from "@/lib/market-clock/calendar";
import { useStoredValue, writeStoredValue } from "@/lib/use-stored-value";

export type DisplayTz = "ET" | "TR";

const STORAGE_KEY = "mkt-clock-tz";
const MARKET_KEY = "mkt-clock-market";

interface ClockTzCtx {
  displayTz: DisplayTz;
  toggleTz: () => void;
  /** Which market the clock is for: futures close, crypto does not. */
  market: ClockMarket;
  setMarket: (market: ClockMarket) => void;
}

const ClockTzContext = createContext<ClockTzCtx>({
  displayTz: "ET",
  toggleTz: () => {},
  market: "futures",
  setMarket: () => {},
});

export function ClockTzProvider({ children }: { children: ReactNode }) {
  const stored = useStoredValue(STORAGE_KEY, "ET");
  const displayTz: DisplayTz = stored === "TR" ? "TR" : "ET";

  const toggleTz = useCallback(() => {
    writeStoredValue(STORAGE_KEY, displayTz === "ET" ? "TR" : "ET");
  }, [displayTz]);

  const market: ClockMarket = useStoredValue(MARKET_KEY, "futures") === "crypto" ? "crypto" : "futures";
  const setMarket = useCallback((next: ClockMarket) => writeStoredValue(MARKET_KEY, next), []);

  const value = useMemo(
    () => ({ displayTz, toggleTz, market, setMarket }),
    [displayTz, toggleTz, market, setMarket]
  );

  return <ClockTzContext.Provider value={value}>{children}</ClockTzContext.Provider>;
}

export function useClockTz() {
  return useContext(ClockTzContext);
}
