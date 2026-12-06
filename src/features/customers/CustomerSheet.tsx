import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../db/db";
import { recordPayment } from "../../db/customers";
import { formatNaira, nairaToKobo } from "../../lib/money";
import type { Customer } from "../../types";

interface Props {
  customer: Customer;
  owed: number;
  onClose: () => void;
}

const LABELS = {
  sale: "Sale on credit",
  payment: "Payment",
  adjustment: "Adjustment",
} as const;

export function CustomerSheet({ customer, owed, onClose }: Props) {
  const entries = useLiveQuery(
    async () =>
      (
        await db.debtEntries
          .where("customerId")
          .equals(customer.id)
          .sortBy("createdAt")
      ).reverse(),
    [customer.id],
  );

  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  // Close on Escape. The returned function removes the listener (cleanup).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function pay(kobo: number | null) {
    if (kobo === null) return setError("Enter a valid amount, like 5000.");
    try {
      await recordPayment(customer.id, kobo);
      setAmount("");
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not record the payment.",
      );
    }
  }

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-label={customer.name}>
        <div className="chead">
          <div>
            <h2>{customer.name}</h2>
            <small>
              {owed > 0 ? `Owes ${formatNaira(owed)}` : "Nothing owed"}
            </small>
          </div>
          <button className="x" onClick={onClose}>
            Close
          </button>
        </div>

        {owed > 0 && (
          <div className="pay">
            <label>
              Payment received (₦)
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputMode="decimal"
                placeholder="5000"
              />
            </label>
            {error && <p className="error">{error}</p>}
            <button
              className="primary"
              onClick={() => pay(nairaToKobo(amount))}
            >
              Record payment
            </button>
            <button className="ghost wide" onClick={() => pay(owed)}>
              Clear the whole debt · {formatNaira(owed)}
            </button>
          </div>
        )}

        <h3>History</h3>
        {entries && entries.length === 0 && (
          <p className="muted">No entries yet.</p>
        )}
        {entries?.map((e) => (
          <div className="row" key={e.id}>
            <div>
              <b>{LABELS[e.reason]}</b>
              <small>
                {new Date(e.createdAt).toLocaleDateString("en-NG", {
                  day: "numeric",
                  month: "short",
                })}
                {", "}
                {new Date(e.createdAt).toLocaleTimeString("en-NG", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </small>
            </div>
            <span className={"amt " + (e.amountKobo < 0 ? "ok-t" : "debt-t")}>
              {e.amountKobo < 0 ? "−" : "+"}
              {formatNaira(Math.abs(e.amountKobo))}
            </span>
          </div>
        ))}
        <p className="tip">The balance is the total of these entries.</p>
      </div>
    </>
  );
}
