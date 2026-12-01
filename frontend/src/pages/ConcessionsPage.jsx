
import { useEffect, useState } from "react";
import api from "../services/api";
import CashierNav from "../components/CashierNav";
import { formatPeso } from "../utils/format";

const MAX_PER_ITEM = 10;
const MAX_PER_COMBO = 5;
const MAX_UNITS = 30;

export default function ConcessionsPage() {
  const [items, setItems] = useState([]);
  const [combos, setCombos] = useState([]);
  const [cart, setCart] = useState([]);
  const [comboCart, setComboCart] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadAll() {
    try {
      const [itemResponse, comboResponse] = await Promise.all([
        api.get("/inventory"),
        api.get("/combos")
      ]);
      setItems(itemResponse.data);
      setCombos(comboResponse.data);
    } catch (err) {
      console.error("Failed to load items:", err);
      setError("Unable to load items.");
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  // Supplies (tissue, alcohol, cleaner) are not for sale
  const sellable = items.filter((item) => item.category !== "Supply");

  const filtered = sellable.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) &&
      (category === "" || item.category === category)
  );

  // How many items and combos are in the cart right now
  function cartUnits() {
    return (
      cart.reduce((sum, line) => sum + line.quantity, 0) +
      comboCart.reduce((sum, line) => sum + line.quantity, 0)
    );
  }

  function addToCart(item) {
    setError("");
    setMessage("");

    if (cartUnits() >= MAX_UNITS) {
      setError(`A single sale can have up to ${MAX_UNITS} items.`);
      return;
    }

    const existing = cart.find((line) => line.id === item.id);

    if (existing) {
      if (existing.quantity >= item.stock) {
        setError(`Only ${item.stock} of ${item.name} in stock.`);
        return;
      }
      if (existing.quantity >= MAX_PER_ITEM) {
        setError(`You can sell up to ${MAX_PER_ITEM} of one item per sale.`);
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
    if (change > 0 && cartUnits() >= MAX_UNITS) {
      setError(`A single sale can have up to ${MAX_UNITS} items.`);
      return;
    }
    setCart(
      cart
        .map((line) => {
          if (line.id !== id) return line;
          const next = line.quantity + change;
          return { ...line, quantity: Math.min(next, line.stock, MAX_PER_ITEM) };
        })
        .filter((line) => line.quantity > 0)
    );
  }

  function addComboToCart(combo) {
    setError("");
    setMessage("");

    if (cartUnits() >= MAX_UNITS) {
      setError(`A single sale can have up to ${MAX_UNITS} items.`);
      return;
    }

    const existing = comboCart.find((line) => line.id === combo.id);

    if (existing) {
      if (existing.quantity >= combo.available) {
        setError(`Only ${combo.available} of ${combo.name} can be made from the stock.`);
        return;
      }
      if (existing.quantity >= MAX_PER_COMBO) {
        setError(`You can sell up to ${MAX_PER_COMBO} of one combo per sale.`);
        return;
      }
      setComboCart(
        comboCart.map((line) =>
          line.id === combo.id ? { ...line, quantity: line.quantity + 1 } : line
        )
      );
    } else {
      setComboCart([
        ...comboCart,
        { id: combo.id, name: combo.name, price: combo.price, available: combo.available, quantity: 1 }
      ]);
    }
  }

  function changeComboQuantity(id, change) {
    setError("");
    if (change > 0 && cartUnits() >= MAX_UNITS) {
      setError(`A single sale can have up to ${MAX_UNITS} items.`);
      return;
    }
    setComboCart(
      comboCart
        .map((line) => {
          if (line.id !== id) return line;
          const next = line.quantity + change;
          return { ...line, quantity: Math.min(next, line.available, MAX_PER_COMBO) };
        })
        .filter((line) => line.quantity > 0)
    );
  }

  const total =
    cart.reduce((sum, line) => sum + Number(line.unit_price) * line.quantity, 0) +
    comboCart.reduce((sum, line) => sum + Number(line.price) * line.quantity, 0);

  const cartIsEmpty = cart.length === 0 && comboCart.length === 0;

  async function handleSale() {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await api.post("/sales", {
        items: cart.map((line) => ({ item_id: line.id, quantity: line.quantity })),
        combos: comboCart.map((line) => ({ combo_id: line.id, quantity: line.quantity }))
      });

      setMessage(
        `Sale ${response.data.reference_code} recorded. Collect ${formatPeso(response.data.total_amount)}.`
      );
      setCart([]);
      setComboCart([]);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to record the sale.");
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <CashierNav />
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        <h1 className="mb-4 text-3xl font-bold">Snack Bar</h1>

        <div className="grid gap-6 md:grid-cols-[1fr_340px]">
          <section>
            {/* Combos */}
            {combos.length > 0 && (
              <div className="mb-6">
                <h2 className="mb-3 text-xl font-bold text-amber-300">Combo deals</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {combos.map((combo) => {
                    const saves = Number(combo.regular_price) - Number(combo.price);
                    const out = combo.available < 1;
                    return (
                      <div
                        key={combo.id}
                        className="rounded-lg border-2 border-amber-400 bg-white p-4 shadow"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold">{combo.name}</h3>
                          <span className="rounded bg-amber-400 px-2 py-0.5 text-xs font-bold text-black">
                            Save {formatPeso(saves)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-gray-400">
                          {combo.components.map((x) => `${x.quantity} x ${x.name}`).join(", ")}
                        </p>
                        <p className="mt-2">
                          <span className="mr-2 text-sm text-gray-500 line-through">
                            {formatPeso(combo.regular_price)}
                          </span>
                          <span className="text-lg font-bold text-red-700">
                            {formatPeso(combo.price)}
                          </span>
                        </p>
                        <button
                          onClick={() => addComboToCart(combo)}
                          disabled={out}
                          className="mt-3 w-full rounded bg-red-700 py-2 text-sm text-white hover:bg-red-800 disabled:opacity-50"
                        >
                          {out ? "Out of stock" : "Add combo"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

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

            {cartIsEmpty && <p className="text-gray-500">No items added yet.</p>}

            <div className="space-y-3">
              {comboCart.map((line) => (
                <div key={`combo-${line.id}`} className="border-b pb-3">
                  <div className="flex justify-between">
                    <span className="font-medium">
                      {line.name}
                      <span className="ml-2 rounded bg-amber-100 px-1 text-xs text-amber-800">Combo</span>
                    </span>
                    <span>{formatPeso(Number(line.price) * line.quantity)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={() => changeComboQuantity(line.id, -1)}
                      className="rounded border px-2"
                    >
                      −
                    </button>
                    <span>{line.quantity}</span>
                    <button
                      onClick={() => changeComboQuantity(line.id, 1)}
                      disabled={line.quantity >= line.available}
                      className="rounded border px-2 disabled:opacity-40"
                    >
                      +
                    </button>
                    <button
                      onClick={() => setComboCart(comboCart.filter((l) => l.id !== line.id))}
                      className="ml-auto text-sm text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}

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
                      onClick={() => setCart(cart.filter((l) => l.id !== line.id))}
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
              disabled={cartIsEmpty || saving}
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