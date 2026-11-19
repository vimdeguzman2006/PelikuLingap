import { useEffect, useState } from "react";
import api from "../services/api";
import CashierNav from "../components/CashierNav";
import { formatPeso } from "../utils/format";

export default function ConcessionsPage() {
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadItems() {
    try {
      const response = await api.get("/inventory");
      setItems(response.data);
    } catch (err) {
      console.error("Failed to load items:", err);
      setError("Unable to load items.");
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  // Supplies (tissue, alcohol, cleaner) are not for sale
  const sellable = items.filter((item) => item.category !== "Supply");

  const filtered = sellable.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) &&
      (category === "" || item.category === category)
  );

  function addToCart(item) {
    setError("");
    setMessage("");

    const existing = cart.find((line) => line.id === item.id);

    if (existing) {
      if (existing.quantity >= item.stock) {
        setError(`Only ${item.stock} of ${item.name} in stock.`);
        return;
      }
      setCart(
        cart.map((line) =>
          line.id === item.id ? { ...line, quantity: line.quantity + 1 } : line
        )
      );
    } else {
      setCart([
        ...cart,
        { id: item.id, name: item.name, unit_price: item.unit_price, stock: item.stock, quantity: 1 }
      ]);
    }
  }

  function changeQuantity(id, change) {
    setError("");
    setCart(
      cart
        .map((line) => {
          if (line.id !== id) return line;
          const next = line.quantity + change;
          return { ...line, quantity: Math.min(next, line.stock) };
        })
        .filter((line) => line.quantity > 0)
    );
  }

  function removeFromCart(id) {
    setCart(cart.filter((line) => line.id !== id));
  }

  const total = cart.reduce(
    (sum, line) => sum + Number(line.unit_price) * line.quantity,
    0
  );

  async function handleSale() {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await api.post("/sales", {
        items: cart.map((line) => ({ item_id: line.id, quantity: line.quantity }))
      });

      setMessage(`Sale #${response.data.id} recorded. Collect ${formatPeso(response.data.total_amount)}.`);
      setCart([]);
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to record the sale.");
      await loadItems();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <CashierNav />
      <main className="mx-auto max-w-6xl p-6">
        <h1 className="mb-4 text-3xl font-bold">Snack Bar</h1>

        <div className="grid gap-6 md:grid-cols-[1fr_340px]">
          <section>
            <div className="mb-4 grid gap-3 rounded-lg bg-white p-4 shadow md:grid-cols-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search items..."
                className="rounded border p-3"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded border p-3"
              >
                <option value="">All Categories</option>
                <option value="Snack">Snack</option>
                <option value="Drink">Drink</option>
                <option value="Merchandise">Merchandise</option>
              </select>
            </div>

            {filtered.length === 0 && <p className="text-gray-500">No items found.</p>}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item) => (
                <div key={item.id} className="rounded-lg bg-white p-4 shadow">
                  <p className="text-xs uppercase text-gray-500">{item.category}</p>
                  <h3 className="font-semibold">{item.name}</h3>
                  <p className="mt-1 text-lg font-bold text-red-700">
                    {formatPeso(item.unit_price)}
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    {item.stock} in stock
                    {Boolean(item.is_low) && (
                      <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                        Low
                      </span>
                    )}
                  </p>
                  <button
                    onClick={() => addToCart(item)}
                    disabled={item.stock < 1}
                    className="mt-3 w-full rounded bg-neutral-950 py-2 text-sm text-amber-400 hover:bg-neutral-800 disabled:opacity-50"
                  >
                    {item.stock < 1 ? "Out of stock" : "Add"}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <aside className="h-fit rounded-lg bg-white p-5 shadow">
            <h2 className="mb-4 text-xl font-bold">Current Sale</h2>

            {cart.length === 0 && <p className="text-gray-500">No items added yet.</p>}

            <div className="space-y-3">
              {cart.map((line) => (
                <div key={line.id} className="border-b pb-3">
                  <div className="flex justify-between">
                    <span className="font-medium">{line.name}</span>
                    <span>{formatPeso(Number(line.unit_price) * line.quantity)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={() => changeQuantity(line.id, -1)}
                      className="rounded border px-2"
                    >
                      −
                    </button>
                    <span>{line.quantity}</span>
                    <button
                      onClick={() => changeQuantity(line.id, 1)}
                      disabled={line.quantity >= line.stock}
                      className="rounded border px-2 disabled:opacity-40"
                    >
                      +
                    </button>
                    <button
                      onClick={() => removeFromCart(line.id)}
                      className="ml-auto text-sm text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xl font-bold">Total: {formatPeso(total)}</p>

            {error && <p className="mt-3 text-red-600">{error}</p>}
            {message && <p className="mt-3 text-green-700">{message}</p>}

            <button
              onClick={handleSale}
              disabled={cart.length === 0 || saving}
              className="mt-4 w-full rounded bg-red-700 py-3 text-white hover:bg-red-800 disabled:opacity-50"
            >
              {saving ? "Processing..." : "Complete Sale"}
            </button>
          </aside>
        </div>
      </main>
    </div>
  );
}