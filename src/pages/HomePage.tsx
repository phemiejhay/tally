import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { useStock } from "../features/stock/useStock";
import { formatNaira } from "../lib/money";

export function HomePage() {
  const sales = useLiveQuery(async () => {
    const start = new Date();
    start.setHours(0, 0, 0, 0); // midnight this morning
    const rows = await db.sales
      .where("createdAt")
      .aboveOrEqual(start.getTime())
      .toArray();
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  }, []);
  const products = useLiveQuery(
    () => db.products.filter((p) => !p.deletedAt).toArray(),
    [],
  );
  const stock = useStock();

  if (!sales || !products || !stock) return <p className="muted">Loading…</p>;

  const total = sales.reduce((t, s) => t + s.totalKobo, 0);
  const lowItems = products.filter(
    (p) => (stock.get(p.id) ?? 0) <= p.lowStockAt,
  );

  return (
    <div className="grid">
      <div className="hero span2">
        <div className="lbl">Sold today</div>
        <div className="big">{formatNaira(total)}</div>
        <div className="meta">
          {sales.length} {sales.length === 1 ? "sale" : "sales"}
        </div>
        <Link className="cta" to="/sell">
          New sale
        </Link>
      </div>

      <div className="stat">
        <span className="lbl">Running low</span>
        <b>
          {lowItems.length} {lowItems.length === 1 ? "item" : "items"}
        </b>
        <small>
          {lowItems
            .slice(0, 3)
            .map((p) => p.name)
            .join(", ") || "All stocked up"}
        </small>
      </div>

      <div className="card">
        <h2>Recent sales</h2>
        {sales.length === 0 && (
          <p className="muted">
            No sales yet today. Tap New sale to record your first one.
          </p>
        )}
        {sales.slice(0, 5).map((s) => (
          <div key={s.id} className="row">
            <div>
              <b>{formatNaira(s.totalKobo)}</b>
              <small>
                {new Date(s.createdAt).toLocaleTimeString("en-NG", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
                {" · "}
                {s.items.reduce((t, i) => t + i.qty, 0)} items
              </small>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
