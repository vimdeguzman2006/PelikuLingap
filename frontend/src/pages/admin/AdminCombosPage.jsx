import { useEffect, useState } from "react";
import api from "../../services/api";
import { formatPeso } from "../../utils/format";

const emptyLine = { item_id: "", quantity: "1" };
const emptyForm = { name: "", price: "", lines: [{ ...emptyLine }, { ...emptyLine }] };

export default function AdminCombosPage() {
  const [combos, setCombos] = useState([]);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadAll() {
    try {
      const [comboResponse, itemResponse] = await Promise.all([
        api.get("/combos"),
        api.get("/inventory")
      ]);
      setCombos(comboResponse.data);
      setItems(itemResponse.data.filter((item) => item.category !== "Supply"));
    } catch (err) {
      console.error("Failed to load combos:", err);
      setError("Unable to load combos.");
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function clearNotes() {
    setMessage("");
    setError("");
  }

  function setLine(index, changes) {
    setForm((previous) => ({
      ...previous,
      lines: previous.lines.map((line, i) => (i === index ? { ...line, ...changes } : line))
    }));
  }

  function addLine() {
    if (form.lines.length >= 5) return;
    setForm((previous) => ({ ...previous, lines: [...previous.lines, { ...emptyLine }] }));
  }

  function removeLine(index) {
    setForm((previous) => ({
      ...previous,
      lines: previous.lines.filter((_, i) => i !== index)
    }));
  }

  // The regular price of what is in the form right now
  const regularTotal = form.lines.reduce((sum, line) => {
    const item = items.find((i) => String(i.id) === line.item_id);
    return item ? sum + Number(item.unit_price) * Number(line.quantity || 0) : sum;
  }, 0);
  const savings = regularTotal - Number(form.price || 0);

  function startEdit(combo) {
    clearNotes();
    setEditingId(combo.id);
    setForm({
      name: combo.name,
      price: String(Number(combo.price)),
      lines: combo.components.map((c) => ({ item_id: String(c.item_id), quantity: String(c.quantity) }))
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    clearNotes();
  }

  async function handleSave(event) {
    event.preventDefault();
    clearNotes();

    const lines = form.lines.filter((line) => line.item_id !== "");
    if (lines.length < 2) {
      setError("A combo needs at least 2 different items.");
      return;
    }

    const payload = {
      name: form.name,
      price: Number(form.price),
      items: lines.map((line) => ({
        item_id: Number(line.item_id),
        quantity: Number(line.quantity)
      }))
    };

    try {
      setSaving(true);
      if (editingId !== null) {
        await api.put(`/combos/${editingId}`, payload);
        setMessage("Combo updated.");
      } else {
        await api.post("/combos", payload);
        setMessage("Combo created.");
      }
      setEditingId(null);
      setForm(emptyForm);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save the combo.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(combo) {
    try {
      clearNotes();
      const response = await api.put(`/combos/${combo.id}/active`, {
        is_active: !Number(combo.is_active)
      });
      setMessage(response.data.message);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to change the combo.");
    }
  }

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Snack Combos</h1>

      <form
        onSubmit={handleSave}
        className="mb-6 grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-2"
      >
        <h2 className="text-xl font-semibold md:col-span-2">
          {editingId !== null ? "Edit combo" : "Create a combo"}
        </h2>
        <p className="text-sm text-gray-600 md:col-span-2">
          A combo is a bundle of at least 2 different items sold at the snack bar for one fixed price.
          It must cost less than buying the items separately. Changing a combo does not change past sales.
        </p>

        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Combo name, like Movie Combo"
          maxLength={60}
          required
          className="rounded border p-3"
        />
        <input
          type="number"
          min="1"
          step="0.01"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          placeholder="Combo price"
          required
          className="rounded border p-3"
        />

        <div className="space-y-3 md:col-span-2">
          <p className="text-sm font-medium">What is in it</p>
          {form.lines.map((line, index) => (
            <div key={index} className="grid gap-3 sm:grid-cols-[1fr_110px_auto]">
              <select
                value={line.item_id}
                onChange={(e) => setLine(index, { item_id: e.target.value })}
                className="rounded border p-3"
              >
                <option value="">Select an item</option>
                {items.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                    disabled={form.lines.some(
                      (other, i) => i !== index && other.item_id === String(item.id)
                    )}
                  >
                    {item.name} ({formatPeso(item.unit_price)})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                max="10"
                value={line.quantity}
                onChange={(e) => setLine(index, { quantity: e.target.value })}
                className="rounded border p-3"
              />
              <button
                type="button"
                onClick={() => removeLine(index)}
                disabled={form.lines.length <= 2}
                className="rounded bg-gray-200 px-4 py-3 hover:bg-gray-300 disabled:opacity-40"
              >
                Remove
              </button>
            </div>
          ))}
          {form.lines.length < 5 && (
            <button type="button" onClick={addLine} className="text-sm text-red-700 underline">
              Add another item
            </button>
          )}
        </div>

        <div className="rounded border border-dashed p-4 text-sm md:col-span-2">
          <p>
            Bought separately: <strong>{formatPeso(regularTotal)}</strong>
          </p>
          <p className={savings > 0 ? "text-green-700" : "text-red-600"}>
            {form.price === ""
              ? "Enter the combo price to see how much customers save."
              : savings > 0
              ? `Customers save ${formatPeso(savings)}`
              : "The combo price must be lower than the price when bought separately."}
          </p>
        </div>

        <div className="flex gap-3 md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId !== null ? "Update combo" : "Create combo"}
          </button>
          {editingId !== null && (
            <button
              type="button"
              onClick={cancelEdit}
              className="rounded bg-gray-500 px-5 py-3 text-white"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {message && <p className="mb-3 text-green-700">{message}</p>}
      {error && <p className="mb-3 text-red-600">{error}</p>}

      <div className="rounded-lg bg-white p-5 shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950 text-amber-400">
              <tr>
                <th className="p-3">Combo</th>
                <th className="p-3">Includes</th>
                <th className="p-3">Separately</th>
                <th className="p-3">Combo price</th>
                <th className="p-3">Customers save</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {combos.length === 0 && (
                <tr>
                  <td colSpan="7" className="p-4 text-center text-gray-500">
                    No combos yet.
                  </td>
                </tr>
              )}
              {combos.map((c) => {
                const active = Number(c.is_active) === 1;
                return (
                  <tr key={c.id} className="border-t align-top">
                    <td className="p-3 font-medium">{c.name}</td>
                    <td className="p-3">
                      {c.components.map((x) => `${x.quantity} x ${x.name}`).join(", ")}
                    </td>
                    <td className="p-3">{formatPeso(c.regular_price)}</td>
                    <td className="p-3 font-semibold">{formatPeso(c.price)}</td>
                    <td className="p-3 text-green-700">
                      {formatPeso(Number(c.regular_price) - Number(c.price))}
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded px-2 py-1 text-xs font-medium ${
                          active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {active ? "On" : "Off"}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => startEdit(c)}
                          className="rounded bg-amber-500 px-3 py-1 text-white hover:bg-amber-600"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggle(c)}
                          className={`rounded px-3 py-1 text-white ${
                            active ? "bg-gray-500 hover:bg-gray-600" : "bg-green-600 hover:bg-green-700"
                          }`}
                        >
                          {active ? "Turn off" : "Turn on"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}