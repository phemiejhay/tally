import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../db/db";
import { deleteProduct } from "../../db/products";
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

  if (!products) return <p className="muted">Loading…</p>;

  if (products.length === 0) {
    return <p className="muted">No products yet. Add your first one above.</p>;
  }

  return (
    <ul className="card list">
      {products.map((p) => (
        <li key={p.id} className="row">
          <div>
            <b>{p.name}</b>
            <small>Low stock warning at {p.lowStockAt}</small>
          </div>
          <div className="right">
            <span className="price">{formatNaira(p.priceKobo)}</span>
            <button className="ghost" onClick={() => deleteProduct(p.id)}>
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
