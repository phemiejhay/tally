export interface SeqRow<T> {
  seq: number;
  item: T;
}

// Rows come from several tables, each already filtered to "after the cursor".
// Put them in server order and cut off one page.
export function takePage<T>(rows: SeqRow<T>[], limit: number, since: number) {
  const sorted = [...rows].sort((a, b) => a.seq - b.seq);
  const page = sorted.slice(0, limit);

  return {
    page: page.map((r) => r.item),
    cursor: page.length > 0 ? page[page.length - 1].seq : since,
    more: sorted.length > limit,
  };
}
