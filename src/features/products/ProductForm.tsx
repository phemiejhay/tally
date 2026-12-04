import { useState, type FormEvent } from "react";
import { addProduct } from "../../db/products";
import { nairaToKobo } from "../../lib/money";

export function ProductForm() {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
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
      lowStockAt: Number(lowStockAt) || 0,
    });
    setName("");
    setPrice("");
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
        Warn me when stock is at or below
        <input
          type="number"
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
