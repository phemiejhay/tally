import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { seedDemoData } from "../db/seed";
import { useStock } from "../features/stock/useStock";
import { bestSellers, totalsByDay } from "../features/reports/summarise";
import { lastDays } from "../lib/dates";
import { formatNaira } from "../lib/money";

function dayLabel(timestamp: number, index: number, range: number): string {
  const d = new Date(timestamp);
  if (range === 7) return d.toLocaleDateString("en-NG", { weekday: "short" });
  return index % 5 === 0 ? String(d.getDate()) : ""; // label every 5th day when there are 30 bars
}

export function ReportsPage() {
  const [range, setRange] = useState<7 | 30>(7);
  const days = lastDays(range);
  const since = days[0];

  const sales = useLiveQuery(
    () =>
      db.sales
        .where("createdAt")
        .aboveOrEqual(since)
        .filter((s) => !s.deletedAt)
        .toArray(),
    [since],
  );
  const payments = useLiveQuery(
    () =>
      db.debtEntries
        .where("createdAt")
        .aboveOrEqual(since)
        .filter((e) => e.reason === "payment" && !e.deletedAt)
        .toArray(),
    [since],
  );
  const products = useLiveQuery(() => db.products.toArray(), []);
  const stock = useStock();

  if (!sales || !payments || !products || !stock)
    return <p className="muted">Loading…</p>;

  const perDay = totalsByDay(sales, days);
  const peak = Math.max(0, ...perDay);

  const sold = sales.reduce((t, s) => t + s.totalKobo, 0);
  const onCredit = sales.reduce((t, s) => t + (s.totalKobo - s.paidKobo), 0);
  const received = payments.reduce((t, e) => t - e.amountKobo, 0); // payments are negative entries
  const stockValue = products
    .filter((p) => !p.deletedAt)
    .reduce((t, p) => t + Math.max(0, stock.get(p.id) ?? 0) * p.priceKobo, 0);

  const nameOf = (id: string) =>
    products.find((p) => p.id === id)?.name ?? "Deleted product";
  const top = bestSellers(sales, 5);
  const rangeText = range === 7 ? "last 7 days" : "last 30 days";

  return (
    <div className="stack">
      <div className="seg small" role="group" aria-label="Time range">
        <button
          type="button"
          className={range === 7 ? "on" : ""}
          onClick={() => setRange(7)}
        >
          7 days
        </button>
        <button
          type="button"
          className={range === 30 ? "on" : ""}
          onClick={() => setRange(30)}
        >
          30 days
        </button>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="lbl">Sold</span>
          <b>{formatNaira(sold)}</b>
          <small>
            {sales.length} {sales.length === 1 ? "sale" : "sales"}, {rangeText}
          </small>
        </div>
        <div className="stat debt">
          <span className="lbl">Put on credit</span>
          <b>{formatNaira(onCredit)}</b>
          <small>not yet paid for</small>
        </div>
        <div className="stat">
          <span className="lbl">Debt payments in</span>
          <b>{formatNaira(received)}</b>
          <small>
            {payments.length} {payments.length === 1 ? "payment" : "payments"}
          </small>
        </div>
        <div className="stat">
          <span className="lbl">Stock on hand</span>
          <b>{formatNaira(stockValue)}</b>
          <small>right now, at selling prices</small>
        </div>
      </div>

      <div className="card">
        <h2>Sales per day</h2>
        {sold === 0 ? (
          <p className="muted">
            No sales in the {rangeText} yet. Record one on the Sell tab.
          </p>
        ) : (
          <div
            className={"bars" + (range === 30 ? " dense" : "")}
            role="img"
            aria-label={`Sales per day for the ${rangeText}`}
          >
            {days.map((day, i) => (
              <div
                key={day}
                className={"bar" + (i === days.length - 1 ? " now" : "")}
                title={`${new Date(day).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}: ${formatNaira(perDay[i])}`}
              >
                <div className="col">
                  <i
                    style={{
                      height: peak
                        ? `${Math.max(3, (perDay[i] / peak) * 100)}%`
                        : "3%",
                    }}
                  />
                </div>
                <small>{dayLabel(day, i, range)}</small>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2>Best sellers</h2>
        {top.length === 0 && (
          <p className="muted">Nothing sold in the {rangeText} yet.</p>
        )}
        {top.map((t) => (
          <div className="row" key={t.productId}>
            <div>
              <b>{nameOf(t.productId)}</b>
              <small>{t.qty} sold</small>
            </div>
            <span className="amt">{formatNaira(t.revenueKobo)}</span>
          </div>
        ))}
      </div>

      <p className="tip">
        Profit reports will arrive once products have cost prices, and only the
        owner will see them.
      </p>

      {import.meta.env.DEV && (
        <div className="card devtools">
          <h2>Developer tools</h2>
          <p className="muted">
            Adds sample products, customers and 14 days of sales so the charts
            have something to show. This card only appears while developing.
          </p>
          <button className="ghost" onClick={() => seedDemoData()}>
            Load demo data
          </button>
        </div>
      )}
    </div>
  );
}
