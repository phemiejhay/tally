import { useState, type FormEvent } from "react";
import { addProduct } from "../../db/products";
import { nairaToKobo } from "../../lib/money";

export function ProductForm() {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [startingStock, setStartingStock] = useState("0");
  const [lowStockAt, setLowStockAt] = useState("5");
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    const priceKobo = nairaToKobo(price);
    if (!name.trim()) return setError("Give the product a name.");
    if (priceKobo === null) return setError("Enter a valid price, like 1500.");

    setError("");
    await addProduct({
      name: name.trim(),
      priceKobo,
      startingStock: Math.max(0, Math.floor(Number(startingStock) || 0)),
      lowStockAt: Math.max(0, Math.floor(Number(lowStockAt) || 0)),
    });
    setName("");
    setPrice("");
    setStartingStock("0");
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Add a product</h2>

      <label>
        Name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Rice, 5 kg"
        />
      </label>

      <label>
        Price (₦)
        <input
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="9500"
          inputMode="decimal"
        />
      </label>

      <label>
        How many do you have now?
        <input
          type="number"
          min="0"
          value={startingStock}
          onChange={(e) => setStartingStock(e.target.value)}
        />
      </label>

      <label>
        Warn me when stock is at or below
        <input
          type="number"
          min="0"
          value={lowStockAt}
          onChange={(e) => setLowStockAt(e.target.value)}
        />
      </label>

      {error && <p className="error">{error}</p>}

      <button className="primary" type="submit">
        Add product
      </button>
    </form>
  );
}
