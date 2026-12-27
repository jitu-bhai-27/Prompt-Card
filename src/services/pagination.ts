export const DEFAULT_PAGE_SIZE = 1000;

/**
 * Fetches every row across multiple pages using half-open [from, to] ranges
 * until a page returns fewer than `pageSize` rows.
 * Protects against PostgREST's default 1,000-row cap for 1,000+ card libraries.
 */
export async function collectAllPages<T>(
  fetchPage: (from: number, to: number) => Promise<T[]>,
  pageSize = DEFAULT_PAGE_SIZE
): Promise<T[]> {
  if (pageSize <= 0) {
    throw new Error('pageSize must be positive');
  }
  const all: T[] = [];
  let from = 0;

  while (true) {
    const to = from + pageSize - 1;
    const rows = await fetchPage(from, to);
    if (!rows || rows.length === 0) break;
    all.push(...rows);
    if (rows.length < pageSize) break;
    from += pageSize;
  }

  return all;
}
