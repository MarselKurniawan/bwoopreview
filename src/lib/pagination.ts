export const DATA_PAGE_SIZE = 1000;

/** Read until the source is exhausted, never relying on estimated row counts. */
export async function collectAllPages<T>(
  fetchPage: (from: number, to: number) => Promise<T[]>,
): Promise<T[]> {
  const rows: T[] = [];
  const concurrency = 4;
  for (let start = 0; ; start += concurrency * DATA_PAGE_SIZE) {
    const pages = await Promise.all(Array.from({ length: concurrency }, (_, index) => {
      const from = start + index * DATA_PAGE_SIZE;
      return fetchPage(from, from + DATA_PAGE_SIZE - 1);
    }));
    for (const page of pages) rows.push(...page);
    if (pages.some(page => page.length < DATA_PAGE_SIZE)) return rows;
  }
}