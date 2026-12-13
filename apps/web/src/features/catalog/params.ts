import { catalogQuerySchema, type CatalogQuery } from '@meridian/shared';

/**
 * Reads Explore filters from the address bar. Each parameter is checked separately with the
 * shared rules, so one bad value (say ?level=expert from an old link) is simply ignored
 * instead of breaking the whole page.
 */
export function parseCatalogParams(params: URLSearchParams): CatalogQuery {
  const result: Record<string, unknown> = {};
  const shape = catalogQuerySchema.shape;
  for (const key of Object.keys(shape) as (keyof typeof shape)[]) {
    const raw = params.get(key);
    if (raw === null) continue;
    const parsed = shape[key].safeParse(raw);
    if (parsed.success && parsed.data !== undefined) result[key] = parsed.data;
  }
  return result as CatalogQuery;
}
