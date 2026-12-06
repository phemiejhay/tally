import type { Product, SaleItem } from "../../types";
import { formatNaira } from "../../lib/money";

interface Props {
  open: boolean;
  lines: SaleItem[];
  products: Product[];
  itemCount: number;
  total: number;
  saving: boolean;
  onChange: (productId: string, delta: number) => void;
  onRecord: () => void;
  onClose: () => void;
}

export function Cart({
  open,
  lines,
  products,
  itemCount,
  total,
  saving,
  onChange,
  onRecord,
  onClose,
}: Props) {
  const nameOf = (id: string) =>
    products.find((p) => p.id === id)?.name ?? "Unknown product";

  return (
    <aside className={"cart" + (open ? " open" : "")} aria-label="Current sale">
      <div className="chead">
        <div>
          <h2>Current sale</h2>
          <small>
            {itemCount
              ? `${itemCount} item${itemCount > 1 ? "s" : ""}`
              : "Nothing added yet"}
          </small>
        </div>
        <button className="x" onClick={onClose}>
          Close
        </button>
      </div>

      {lines.length === 0 && (
        <p className="empty">Tap a product to add it to the sale.</p>
      )}

      {lines.map((l) => (
        <div className="line" key={l.productId}>
          <div>
            <b>{nameOf(l.productId)}</b>
            <small>{formatNaira(l.unitPriceKobo)} each</small>
          </div>
          <div className="qty">
            <button
              aria-label="Remove one"
              onClick={() => onChange(l.productId, -1)}
            >
              −
            </button>
            <span>{l.qty}</span>
            <button
              aria-label="Add one"
              onClick={() => onChange(l.productId, 1)}
            >
              +
            </button>
          </div>
          <div className="lt">{formatNaira(l.qty * l.unitPriceKobo)}</div>
        </div>
      ))}

      <div className="tot">
        <span>Total</span>
        <strong>{formatNaira(total)}</strong>
      </div>

      <button
        className="primary"
        disabled={lines.length === 0 || saving}
        onClick={onRecord}
      >
        {saving ? "Saving…" : "Record sale"}
      </button>
    </aside>
  );
}
