import { z } from "zod";
import { parseNumberInput } from "@/lib/risk/plan-geometry";
import { FormValidationError, LINE_MAX, TEXT_MAX } from "./form";

/**
 * Fields for server actions that take an object rather than a `FormData`.
 *
 * A server action can be called by anyone with a session, so its TypeScript
 * types promise nothing about what arrives. Blank, null and missing are the
 * same thing here, as they are in a form.
 */

/** Runs `schema` on the value, or on `empty` when it is missing. A plain preprocess refuses a missing key. */
export function withDefault<T extends z.ZodType>(empty: unknown, schema: T) {
  return z.unknown().optional().transform((v) => v ?? empty).pipe(schema as z.ZodType<z.output<T>, unknown>);
}

const words = (label: string, max: number) =>
  withDefault("", z.string(`${label} metin olmalı.`).trim().max(max, `${label} en fazla ${max} karakter olabilir.`));

/** One line of text, "" when blank. */
export const line = (label: string, max = LINE_MAX) => words(label, max);
/** Longer writing, "" when blank. */
export const text = (label: string, max = TEXT_MAX) => words(label, max);

/** One of a Prisma enum's values, or "" when nothing was chosen. */
export function choice<T extends string>(values: Readonly<Record<string, T>>, label: string) {
  return withDefault("", z.enum([...Object.values(values), ""] as (T | "")[], `${label} geçersiz.`));
}

/** A number, or null when blank. */
export const decimal = (label: string) =>
  z.unknown().optional().transform(parseNumberInput).refine((n) => n === null || Number.isFinite(n), `${label} geçerli bir sayı olmalı.`);

/** A web address, or "" when blank. Only https, so a stored link can never run code. */
export const httpsLink = (label: string) =>
  words(label, 2000).refine((v) => v === "" || isHttpsUrl(v), `${label} https:// ile başlayan bir adres olmalı.`);

export function isHttpsUrl(v: string): boolean {
  return URL.canParse(v) && new URL(v).protocol === "https:";
}

export const flag = withDefault(false, z.boolean());

/** The checked value, or an error that names the first field that is wrong. */
export function parseInput<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) throw new FormValidationError(result.error.issues[0]?.message ?? "Geçersiz veri.");
  return result.data;
}

/** Ids reach Prisma's `where`, where an object would be read as a filter that matches many rows. */
export function assertId(id: unknown): asserts id is string {
  if (typeof id !== "string" || id === "" || id.length > 64) throw new FormValidationError("Geçersiz kayıt.");
}
