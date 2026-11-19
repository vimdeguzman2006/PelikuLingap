import { useEffect, useState } from "react";
import api from "../../services/api";
import { formatPeso } from "../../utils/format";

const CATEGORIES = ["Snack", "Drink", "Merchandise", "Supply"];
const LEVELS = ["Out", "Low", "Moderate", "Good"];

const emptyForm = {
  name: "",
  category: "",
  stock: "",
  unit_price: ""
};

const levelBadge = {
  Out: "bg-red-600 text-white",
  Low: "bg-red-100 text-red-800",
  Moderate: "bg-yellow-100 text-yellow-800",
  Good: "bg-green-100 text-green-800"
};

const levelRow = {
  Out: "bg-red-50",
  Low: "bg-red-50",
  Moderate: "bg-yellow-50",
  Good: ""
};

export default function AdminInventoryPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadItems() {
    try {
      const response = await api.get("/inventory");
      setItems(response.data);
    } catch (err) {
      console.error("Failed to load inventory:", err);
      setError("Unable to load inventory.");
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => {
      const next = { ...previous, [name]: value };
      // Supplies are not for sale, so their price is always 0
      if (name === "category" && value === "Supply") next.unit_price = "0";
      return next;
    });
  }

  function handleEdit(item) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      category: item.category,
      stock: String(item.stock),
      unit_price: String(item.unit_price)
    });
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
  }

  async function handleSave(event) {
    event.preventDefault();
    try {
      setSaving(true);
      setMessage("");
      setError("");

      const itemData = {
        name: form.name,
        category: form.category,
        stock: Number(form.stock),
        unit_price: Number(form.unit_price)
      };

      if (editingId !== null) {
        await api.put(`/inventory/${editingId}`, itemData);
        setMessage("Item updated successfully.");
      } else {
        await api.post("/inventory", itemData);
        setMessage("Item saved successfully.");
      }

      setEditingId(null);
      setForm(emptyForm);
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save the item.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRestock(item) {
    const answer = window.prompt(`How many ${item.name} are you adding to stock?`);
    if (answer === null) return;

    try {
      setMessage("");
      setError("");
      const response = await api.put(`/inventory/${item.id}/restock`, {
        quantity: Number(answer)
      });
      setMessage(response.data.message);
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to restock the item.");
    }
  }

  async function handleDelete(item) {
    const confirmed = window.confirm(`Delete "${item.name}"?`);
    if (!confirmed) return;

    try {
      setMessage("");
      setError("");
      await api.delete(`/inventory/${item.id}`);
      if (editingId === item.id) handleCancelEdit();
      setMessage("Item deleted successfully.");
      await loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete the item.");
    }
  }

  const lowCount = items.filter((item) => Number(item.is_low) === 1).length;
  const moderateCount = items.filter((item) => item.stock_level === "Moderate").length;
  const outCount = items.filter((item) => item.stock_level === "Out").length;

  const filteredItems = items.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) &&
      (categoryFilter === "" || item.category === categoryFilter) &&
      (levelFilter === "" || item.stock_level === levelFilter)
  );

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Inventory</h1>

      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Total items</p>
          <p className="text-3xl font-bold">{items.length}</p>
        </div>
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Low (10 or below)</p>
          <p className={`text-3xl font-bold ${lowCount > 0 ? "text-red-700" : ""}`}>
            {lowCount}
          </p>
        </div>
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Moderate (11 to 20)</p>
          <p className={`text-3xl font-bold ${moderateCount > 0 ? "text-yellow-600" : ""}`}>
            {moderateCount}
          </p>
        </div>
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Out of stock</p>
          <p className={`text-3xl font-bold ${outCount > 0 ? "text-red-700" : ""}`}>
            {outCount}
          </p>
        </div>
      </div>

      {lowCount > 0 && (
        <div className="mb-3 rounded border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-800">
          Low stock: {lowCount} {lowCount === 1 ? "item has" : "items have"} 10 or fewer
          left. Restock {lowCount === 1 ? "it" : "them"} now.
        </div>
      )}
      {moderateCount > 0 && (
        <div className="mb-6 rounded border-l-4 border-yellow-500 bg-yellow-50 p-4 text-sm text-yellow-800">
          Moderate stock: {moderateCount} {moderateCount === 1 ? "item has" : "items have"} 11
          to 20 left. Plan a restock soon.
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="mb-8 grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-2"
      >
        <h2 className="text-xl font-semibold md:col-span-2">
          {editingId !== null ? "Edit Item" : "Add New Item"}
        </h2>

        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Item name"
          required
          className="rounded border p-3"
        />
        <select
          name="category"
          value={form.category}
          onChange={handleChange}
          required
          className="rounded border p-3"
        >
          <option value="">Select a category</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input
          name="stock"
          type="number"
          min="0"
          value={form.stock}
          onChange={handleChange}
          placeholder="Stock on hand"
          required
          className="rounded border p-3"
        />
        <input
          name="unit_price"
          type="number"
          min="0"
          step="0.01"
          value={form.unit_price}
          onChange={handleChange}
          placeholder="Unit price"
          required
          disabled={form.category === "Supply"}
          className="rounded border p-3 disabled:bg-gray-100"
        />
        {form.category === "Supply" && (
          <p className="text-sm text-gray-500 md:col-span-2">
            Supplies are for the cinema's own use, so they have no price.
          </p>
        )}

        <p className="text-sm text-gray-500 md:col-span-2">
          Stock levels: Low is 10 or below, Moderate is 11 to 20, and anything above 20 is Good.
        </p>

        <div className="flex gap-3 md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId !== null ? "Update Item" : "Save Item"}
          </button>
          {editingId !== null && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="rounded bg-gray-500 px-5 py-3 text-white"
            >
              Cancel
            </button>
          )}
        </div>

        {message && <p className="text-green-700 md:col-span-2">{message}</p>}
        {error && <p className="text-red-600 md:col-span-2">{error}</p>}
      </form>

      <div className="rounded-lg bg-white p-5 shadow">
        <div className="mb-4 grid gap-3 md:grid-cols-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items..."
            className="rounded border p-3"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Stock Levels</option>
            {LEVELS.map((level) => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
          <button
            onClick={() => {
              setSearch("");
              setCategoryFilter("");
              setLevelFilter("");
            }}
            className="rounded bg-gray-200 p-3 hover:bg-gray-300"
          >
            Clear Filters
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950 text-amber-400">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Item</th>
                <th className="p-3">Category</th>
                <th className="p-3">Stock</th>
                <th className="p-3">Level</th>
                <th className="p-3">Price</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan="7" className="p-4 text-center text-gray-500">
                    No items found.
                  </td>
                </tr>
              )}
              {filteredItems.map((item) => (
                <tr key={item.id} className={`border-t ${levelRow[item.stock_level]}`}>
                  <td className="p-3">{item.id}</td>
                  <td className="p-3 font-medium">{item.name}</td>
                  <td className="p-3">{item.category}</td>
                  <td className="p-3">{item.stock}</td>
                  <td className="p-3">
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium ${levelBadge[item.stock_level]}`}
                    >
                      {item.stock_level}
                    </span>
                  </td>
                  <td className="p-3">
                    {item.category === "Supply" ? "Not for sale" : formatPeso(item.unit_price)}
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRestock(item)}
                        className="rounded bg-green-600 px-3 py-1 text-white hover:bg-green-700"
                      >
                        Restock
                      </button>
                      <button
                        onClick={() => handleEdit(item)}
                        className="rounded bg-amber-500 px-3 py-1 text-white hover:bg-amber-600"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}