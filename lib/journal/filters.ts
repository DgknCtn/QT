import type { Prisma } from "@prisma/client";

export type JournalFilterValues = {
  instrument?: string;
  result?: string;
  session?: string;
  direction?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
};

const KEYS = ["instrument", "result", "session", "direction", "dateFrom", "dateTo", "search"] as const;

/** Only the filters that are set, as a query string; empty when there are none. */
export function journalFilterQuery(f: JournalFilterValues): string {
  const params = new URLSearchParams();
  for (const key of KEYS) if (f[key]) params.set(key, f[key]);
  return params.toString();
}

/** The list, its statistics and the CSV export all select trades with this. */
export function journalWhere(userId: string, f: JournalFilterValues): Prisma.TradeWhereInput {
  const where: Record<string, unknown> = { userId };
  if (f.instrument) where.instrument = f.instrument;
  if (f.result) where.result = f.result;
  if (f.session) where.session = f.session;
  if (f.direction) where.direction = f.direction;
  if (f.dateFrom || f.dateTo) {
    where.date = {
      ...(f.dateFrom ? { gte: new Date(f.dateFrom) } : {}),
      ...(f.dateTo ? { lte: new Date(f.dateTo) } : {}),
    };
  }
  if (f.search) {
    where.OR = [
      { instrument: { contains: f.search, mode: "insensitive" } },
      { notes: { contains: f.search, mode: "insensitive" } },
    ];
  }
  return where;
}
