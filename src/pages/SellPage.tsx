import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { recordSale } from "../db/sales";
import { useStock } from "../features/stock/useStock";
import { ProductTiles } from "../features/sell/ProductTiles";
import { Cart } from "../features/sell/Cart";
import { formatNaira } from "../lib/money";
import type { SaleItem } from "../types";

export function SellPage() {
  const products = useLiveQuery(
    () =>
      db.products
        .orderBy("name")
        .filter((p) => !p.deletedAt)
        .toArray(),
    [],
  );
  const customers = useLiveQuery(
    () =>
      db.customers
        .orderBy("name")
        .filter((c) => !c.deletedAt)
        .toArray(),
    [],
  );
  const stock = useStock();

  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [customerId, setCustomerId] = useState("");
  const [onCredit, setOnCredit] = useState(false);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  if (!products || !customers || !stock)
    return <p className="muted">Loading…</p>;

  if (products.length === 0) {
    return (
      <div className="card">
        <h2>Nothing to sell yet</h2>
        <p className="muted">
          Add your products first, then come back to record sales.
        </p>
        <Link className="primary link-btn" to="/stock">
          Go to Stock
        </Link>
      </div>
    );
  }

  const lines: SaleItem[] = Object.entries(cart).flatMap(([productId, qty]) => {
    const p = products.find((x) => x.id === productId);
    return p ? [{ productId, qty, unitPriceKobo: p.priceKobo }] : [];
  });
  const itemCount = lines.reduce((t, l) => t + l.qty, 0);
  const total = lines.reduce((t, l) => t + l.qty * l.unitPriceKobo, 0);

  const q = query.trim().toLowerCase();
  const visible = products.filter((p) => p.name.toLowerCase().includes(q));

  function flash(message: string) {
    setToast(message);
    setTimeout(() => setToast(""), 2500);
  }

  function change(productId: string, delta: number) {
    const available = stock!.get(productId) ?? 0;
    setCart((prev) => {
      const next = Math.min((prev[productId] ?? 0) + delta, available);
      const copy = { ...prev };
      if (next <= 0) delete copy[productId];
      else copy[productId] = next;
      return copy;
    });
  }

  async function handleRecord() {
    if (lines.length === 0 || saving) return;
    setSaving(true);
    try {
      await recordSale(lines, { customerId: customerId || null, onCredit });
      flash(onCredit ? "Sale put on credit" : "Sale recorded");
      setCart({});
      setCustomerId("");
      setOnCredit(false);
      setOpen(false);
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not record the sale.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="sellwrap">
        <div>
          <input
            className="search"
            placeholder="Search products"
            aria-label="Search products"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <ProductTiles
            products={visible}
            stock={stock}
            cart={cart}
            onAdd={(id) => change(id, 1)}
          />
        </div>

        <Cart
          open={open}
          lines={lines}
          products={products}
          customers={customers}
          customerId={customerId}
          onCredit={onCredit}
          itemCount={itemCount}
          total={total}
          saving={saving}
          onChange={change}
          onCustomer={setCustomerId}
          onMode={setOnCredit}
          onRecord={handleRecord}
          onClose={() => setOpen(false)}
        />
      </div>

      {itemCount > 0 && !open && (
        <button className="cartbar" onClick={() => setOpen(true)}>
          <span>
            {itemCount} item{itemCount > 1 ? "s" : ""}
          </span>
          <b>{formatNaira(total)}</b>
          <span>Review</span>
        </button>
      )}

      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
