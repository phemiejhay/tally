import type { Customer, Product, SaleItem } from "../../types";
import { formatNaira } from "../../lib/money";

interface Props {
  open: boolean;
  lines: SaleItem[];
  products: Product[];
  customers: Customer[];
  customerId: string;
  onCredit: boolean;
  itemCount: number;
  total: number;
  saving: boolean;
  onChange: (productId: string, delta: number) => void;
  onCustomer: (id: string) => void;
  onMode: (credit: boolean) => void;
  onRecord: () => void;
  onClose: () => void;
}

export function Cart(props: Props) {
  const {
    open,
    lines,
    products,
    customers,
    customerId,
    onCredit,
    itemCount,
    total,
    saving,
    onChange,
    onCustomer,
    onMode,
    onRecord,
    onClose,
  } = props;

  const nameOf = (id: string) =>
    products.find((p) => p.id === id)?.name ?? "Unknown product";
  const needCustomer = onCredit && !customerId;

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

      <label>
        Customer
        <select value={customerId} onChange={(e) => onCustomer(e.target.value)}>
          <option value="">Walk-in customer</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      <div className="seg" role="group" aria-label="Payment">
        <button
          type="button"
          className={onCredit ? "" : "on"}
          onClick={() => onMode(false)}
        >
          Paid in full
        </button>
        <button
          type="button"
          className={"cr" + (onCredit ? " on" : "")}
          onClick={() => onMode(true)}
        >
          On credit
        </button>
      </div>

      {needCustomer && (
        <p className="hint">
          {customers.length
            ? "Choose a customer to put this on their account."
            : "Add a customer on the Customers tab first."}
        </p>
      )}

      <div className="tot">
        <span>Total</span>
        <strong>{formatNaira(total)}</strong>
      </div>

      <button
        className="primary"
        disabled={lines.length === 0 || saving || needCustomer}
        onClick={onRecord}
      >
        {saving ? "Saving…" : onCredit ? "Record credit sale" : "Record sale"}
      </button>
    </aside>
  );
}
