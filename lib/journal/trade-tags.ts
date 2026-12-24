import type { Prisma } from "@prisma/client";

/** Makes the trade's tags exactly these; a name given twice is stored once. */
export async function replaceTradeTags(
  tx: Prisma.TransactionClient,
  userId: string,
  tradeId: string,
  tags: { mistakes: string[]; positives: string[] }
): Promise<void> {
  const byName = new Map<string, "MISTAKE" | "POSITIVE">();
  for (const name of tags.mistakes) byName.set(name, "MISTAKE");
  for (const name of tags.positives) if (!byName.has(name)) byName.set(name, "POSITIVE");

  await tx.tradeTag.deleteMany({ where: { tradeId } });
  if (byName.size === 0) return;
  await tx.tag.createMany({
    data: [...byName].map(([name, category]) => ({ userId, name, category })),
    skipDuplicates: true,
  });
  const rows = await tx.tag.findMany({
    where: { userId, name: { in: [...byName.keys()] } },
    select: { id: true },
  });
  await tx.tradeTag.createMany({ data: rows.map(({ id }) => ({ tradeId, tagId: id })) });
}
