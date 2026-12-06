import { useState, type FormEvent } from "react";
import { addCustomer } from "../../db/customers";

export function CustomerForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Enter the customer’s name.");

    setError("");
    await addCustomer({ name: name.trim(), phone: phone.trim() });
    setName("");
    setPhone("");
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Add a customer</h2>

      <label>
        Name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ada Okafor"
        />
      </label>

      <label>
        Phone (optional)
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0803 000 0000"
          inputMode="tel"
        />
      </label>

      {error && <p className="error">{error}</p>}

      <button className="primary" type="submit">
        Add customer
      </button>
    </form>
  );
}
