/**
 * Did a Payload create fail on a unique index (a duplicate)? Payload turns the
 * database error into a ValidationError whose message only lists the fields
 * ("The following field is invalid: email, …"); "must be unique" is in its
 * `data.errors`. Client-safe, no imports.
 */
export function isUniqueError(err: unknown): boolean {
  const errors = (err as { data?: { errors?: { message?: unknown }[] } } | null)?.data?.errors
  const messages = Array.isArray(errors) ? errors.map((e) => String(e?.message ?? '')) : []
  return [String(err), ...messages].some((m) => /unique|duplicate|already exists/i.test(m))
}
