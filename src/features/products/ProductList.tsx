import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../db/db";
import { deleteProduct } from "../../db/products";
import { addStock } from "../../db/stock";
import { useStock } from "../stock/useStock";
import { formatNaira } from "../../lib/money";

export function ProductList() {
  const products = useLiveQuery(
    () =>
      db.products
        .orderBy("name")
        .filter((p) => !p.deletedAt)
        .toArray(),
    [],
  );
  const stock = useStock();

  if (!products || !stock) return <p className="muted">Loading…</p>;

  if (products.length === 0) {
    return <p className="muted">No products yet. Add your first one above.</p>;
  }

  return (
    <ul className="card list">
      {products.map((p) => {
        const left = stock.get(p.id) ?? 0;
        const low = left <= p.lowStockAt;

        return (
          <li key={p.id} className="row">
            <div>
              <b>{p.name}</b>
              <small>{formatNaira(p.priceKobo)}</small>
            </div>
            <div className="right">
              <span className={"pill" + (low ? " warn" : "")}>
                {left < 0
                  ? `Oversold ${-left}`
                  : `${low ? "Low · " : ""}${left}`}
              </span>
              <button className="ghost" onClick={() => addStock(p.id, 10)}>
                +10
              </button>
              <button className="ghost" onClick={() => deleteProduct(p.id)}>
                Delete
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
