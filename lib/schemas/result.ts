import { FormValidationError } from "./form";

/** Production hides thrown messages, so what the user can fix comes back as a value. */
export type ActionResult = { ok: true } | { ok: false; error: string };

/** A validation problem as a result. Anything else is not the user's to fix and is thrown on. */
export function failure(e: unknown): { ok: false; error: string } {
  if (e instanceof FormValidationError) return { ok: false, error: e.message };
  throw e;
}
