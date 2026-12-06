import type { Product } from "../../types";
import { formatNaira } from "../../lib/money";

interface Props {
  products: Product[];
  stock: Map<string, number>;
  cart: Record<string, number>;
  onAdd: (productId: string) => void;
}

export function ProductTiles({ products, stock, cart, onAdd }: Props) {
  if (products.length === 0) {
    return <p className="muted">No products match your search.</p>;
  }

  return (
    <div className="tiles">
      {products.map((p) => {
        const left = stock.get(p.id) ?? 0;
        const inCart = cart[p.id] ?? 0;

        return (
          <button
            key={p.id}
            className={"tile" + (left <= 0 ? " out" : "")}
            disabled={left <= 0}
            onClick={() => onAdd(p.id)}
          >
            {inCart > 0 && <span className="badge">{inCart}</span>}
            <b>{p.name}</b>
            <span className="pr">{formatNaira(p.priceKobo)}</span>
            <small className={left <= p.lowStockAt ? "low" : ""}>
              {left <= 0 ? "Out of stock" : `${left} left`}
            </small>
          </button>
        );
      })}
    </div>
  );
}
