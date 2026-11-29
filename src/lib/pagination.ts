/** Page numbers around the current one, with gaps: 1 … 4 5 6 … 20. */
export function pageList(page: number, pages: number) {
  const wanted = new Set([1, pages, page - 1, page, page + 1]);
  const list: (number | "gap")[] = [];
  for (let p = 1; p <= pages; p++) {
    if (!wanted.has(p)) continue;
    const last = list.at(-1);
    if (typeof last === "number" && p - last > 1) list.push("gap");
    list.push(p);
  }
  return list;
}
