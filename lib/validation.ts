import type { ZodError } from "zod";

/** First error message per field, e.g. { email: "Enter a valid email address." }. */
export function firstFieldErrors<K extends string>(error: ZodError): Partial<Record<K, string>> {
  const out: Partial<Record<K, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as K;
    if (key !== undefined && !out[key]) out[key] = issue.message;
  }
  return out;
}
