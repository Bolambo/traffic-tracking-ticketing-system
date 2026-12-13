export const ROAD_HISTORY_PAGE_SIZE = 20;

export function parseRoadHistoryPage(value: string | undefined): number {
  if (!value || !/^\d+$/.test(value)) return 1;

  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export function getRoadHistoryPageCount(totalCount: number): number {
  if (!Number.isSafeInteger(totalCount) || totalCount <= 0) return 0;
  return Math.ceil(totalCount / ROAD_HISTORY_PAGE_SIZE);
}
