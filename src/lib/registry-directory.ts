export const REGISTRY_PAGE_SIZE = 20;

export type RegistryQueryResult<T> =
  | { state: "available"; data: T }
  | { state: "error"; message: string };

export function parseRegistryPage(value: unknown): number {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100_000) : 1;
}

export function getRegistryPageCount(totalCount: number, pageSize = REGISTRY_PAGE_SIZE): number {
  if (!Number.isFinite(totalCount) || totalCount <= 0) return 0;
  return Math.ceil(totalCount / pageSize);
}

export function makeIlikePattern(value: string): string {
  const escaped = value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
  return `%${escaped}%`;
}

export function registryPageHref(
  pathname: string,
  filters: Readonly<Record<string, string>>,
  page: number,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function clampRegistryPage(requestedPage: number, totalCount: number): number {
  const pageCount = getRegistryPageCount(totalCount);
  return pageCount === 0 ? 1 : Math.min(requestedPage, pageCount);
}
