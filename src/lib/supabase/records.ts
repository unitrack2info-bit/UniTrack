import { createClient } from "./server";
type Database = Awaited<ReturnType<typeof createClient>>;
/** Reject truncated or changing result sets rather than calculate from partial data. */
export async function allRows<T>(db: Database, table: string, owner: string): Promise<T[]> {
  const rows: T[] = [];
  let expected: number | null = null;
  for (let start = 0; ; start += 500) {
    const { data, error, count } = await db.from(table).select("*", { count: "exact" }).eq("owner_id", owner).order("id", { ascending: true }).range(start, start + 499);
    if (error || count === null || !data || (expected !== null && count !== expected)) throw new Error("Unable to load all records");
    expected = count;
    rows.push(...data as T[]);
    if (rows.length === count) return rows;
    if (rows.length > count || data.length !== 500) throw new Error("Incomplete records");
  }
}
