import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { useDebt } from "../features/customers/useDebt";
import { CustomerForm } from "../features/customers/CustomerForm";
import { CustomerSheet } from "../features/customers/CustomerSheet";
import { formatNaira } from "../lib/money";

export function CustomersPage() {
  const customers = useLiveQuery(
    () =>
      db.customers
        .orderBy("name")
        .filter((c) => !c.deletedAt)
        .toArray(),
    [],
  );
  const debt = useDebt();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!customers || !debt) return <p className="muted">Loading…</p>;

  const owedBy = (id: string) => debt.get(id) ?? 0;
  const sorted = [...customers].sort((a, b) => owedBy(b.id) - owedBy(a.id));
  const totalOwed = customers.reduce((t, c) => t + owedBy(c.id), 0);
  const debtors = customers.filter((c) => owedBy(c.id) > 0).length;
  const selected = customers.find((c) => c.id === selectedId);

  return (
    <div className="stack">
      <div className="hero debtc">
        <div className="lbl">Owed to you</div>
        <div className="big">{formatNaira(totalOwed)}</div>
        <div className="meta">
          {debtors === 0
            ? "Nobody owes you anything"
            : `across ${debtors} customer${debtors > 1 ? "s" : ""}`}
        </div>
      </div>

      <CustomerForm />

      {sorted.length === 0 ? (
        <p className="muted">
          No customers yet. Add one above to start selling on credit.
        </p>
      ) : (
        <div className="card list">
          {sorted.map((c) => {
            const owed = owedBy(c.id);
            return (
              <button
                key={c.id}
                className="row cust"
                onClick={() => setSelectedId(c.id)}
              >
                <span className="av">
                  {c.name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
                <div>
                  <b>{c.name}</b>
                  <small>{c.phone ?? "No phone number"}</small>
                </div>
                <span className={"amt " + (owed > 0 ? "debt-t" : "ok-t")}>
                  {owed > 0 ? formatNaira(owed) : "Settled"}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {selected && (
        <CustomerSheet
          customer={selected}
          owed={owedBy(selected.id)}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
