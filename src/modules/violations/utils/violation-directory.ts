export type ViolationSearchFilters = { name: string };

export function readViolationSearch(search: { name?: unknown }): ViolationSearchFilters {
  return {
    name: typeof search.name === "string" ? [...search.name.trim()].slice(0, 120).join("") : "",
  };
}
