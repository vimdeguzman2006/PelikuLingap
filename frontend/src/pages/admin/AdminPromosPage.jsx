import { useEffect, useState } from "react";
import api from "../../services/api";
import { formatDate, formatPeso } from "../../utils/format";

const KIND_LABELS = {
  code: "Promo code",
  senior: "Senior citizen (counter)",
  pwd: "PWD (counter)",
  student: "Student (counter)"
};

const emptyForm = {
  name: "",
  code: "",
  percent: "",
  valid_until: "",
  max_uses: "",
  per_user_limit: "1",
  description: ""
};

export default function AdminPromosPage() {
  const [promos, setPromos] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadPromos() {
    try {
      const response = await api.get("/promos");
      setPromos(response.data);
    } catch (err) {
      console.error("Failed to load promos:", err);
      setError("Unable to load promos.");
    }
  }

  useEffect(() => {
    loadPromos();
  }, []);

  function clearNotes() {
    setMessage("");
    setError("");
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: name === "code" ? value.toUpperCase().replace(/[^A-Z0-9]/g, "") : value
    }));
  }

  async function handleCreate(event) {
    event.preventDefault();
    try {
      setSaving(true);
      clearNotes();
      await api.post("/promos", {
        ...form,
        percent: Number(form.percent)
      });
      setMessage("Promo code created.");
      setForm(emptyForm);
      await loadPromos();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create the promo.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(promo) {
    clearNotes();
    setEditing({
      id: promo.id,
      kind: promo.kind,
      name: promo.name,
      percent: String(Number(promo.percent)),
      description: promo.description || "",
      valid_until: promo.valid_until || "",
      max_uses: promo.max_uses === null ? "" : String(promo.max_uses),
      per_user_limit: String(promo.per_user_limit)
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSaveEdit(event) {
    event.preventDefault();
    try {
      clearNotes();
      await api.put(`/promos/${editing.id}`, {
        percent: Number(editing.percent),
        description: editing.description,
        valid_until: editing.valid_until,
        max_uses: editing.max_uses,
        per_user_limit: editing.per_user_limit
      });
      setMessage("Promo updated.");
      setEditing(null);
      await loadPromos();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update the promo.");
    }
  }

  async function handleToggle(promo) {
    try {
      clearNotes();
      const response = await api.put(`/promos/${promo.id}/active`, {
        is_active: !Number(promo.is_active)
      });
      setMessage(response.data.message);
      await loadPromos();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to change the promo.");
    }
  }

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Promos</h1>

      <form
        onSubmit={handleCreate}
        autoComplete="off"
        className="mb-6 grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-3"
      >
        <h2 className="text-xl font-semibold md:col-span-3">Create a promo code</h2>
        <p className="text-sm text-gray-600 md:col-span-3">
          Customers type the code when they pay for tickets online. Senior citizen, PWD,
          and student discounts are below in the list, and the counter cashier applies
          them after checking an ID.
        </p>
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Name, like Welcome offer"
          required
          className="rounded border p-3"
        />
        <input
          name="code"
          value={form.code}
          onChange={handleChange}
          placeholder="Code, like WELCOME10"
          minLength={4}
          maxLength={20}
          required
          className="rounded border p-3 font-mono"
        />
        <input
          name="percent"
          type="number"
          min="1"
          max="50"
          step="0.5"
          value={form.percent}
          onChange={handleChange}
          placeholder="Percent off (1 to 50)"
          required
          className="rounded border p-3"
        />
        <label className="text-sm text-gray-600">
          <span className="mb-1 block">Valid until (optional)</span>
          <input
            name="valid_until"
            type="date"
            value={form.valid_until}
            onChange={handleChange}
            className="w-full rounded border p-3"
          />
        </label>
        <label className="text-sm text-gray-600">
          <span className="mb-1 block">Total uses (blank for no limit)</span>
          <input
            name="max_uses"
            type="number"
            min="1"
            value={form.max_uses}
            onChange={handleChange}
            className="w-full rounded border p-3"
          />
        </label>
        <label className="text-sm text-gray-600">
          <span className="mb-1 block">Uses per customer</span>
          <input
            name="per_user_limit"
            type="number"
            min="1"
            max="10"
            value={form.per_user_limit}
            onChange={handleChange}
            required
            className="w-full rounded border p-3"
          />
        </label>
        <input
          name="description"
          value={form.description}
          onChange={handleChange}
          placeholder="Short description shown on the Promos page (optional)"
          maxLength={200}
          className="rounded border p-3 md:col-span-3"
        />
        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Create promo code"}
          </button>
        </div>
      </form>

      {editing && (
        <form
          onSubmit={handleSaveEdit}
          className="mb-6 grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-3"
        >
          <h2 className="text-lg font-semibold md:col-span-3">Edit {editing.name}</h2>
          <input
            type="number"
            min="1"
            max="50"
            step="0.5"
            value={editing.percent}
            onChange={(e) => setEditing({ ...editing, percent: e.target.value })}
            placeholder="Percent off"
            required
            className="rounded border p-3"
          />
          <input
            value={editing.description}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            placeholder="Description"
            maxLength={200}
            className="rounded border p-3 md:col-span-2"
          />
          {editing.kind === "code" && (
            <>
              <label className="text-sm text-gray-600">
                <span className="mb-1 block">Valid until</span>
                <input
                  type="date"
                  value={editing.valid_until}
                  onChange={(e) => setEditing({ ...editing, valid_until: e.target.value })}
                  className="w-full rounded border p-3"
                />
              </label>
              <label className="text-sm text-gray-600">
                <span className="mb-1 block">Total uses</span>
                <input
                  type="number"
                  min="1"
                  value={editing.max_uses}
                  onChange={(e) => setEditing({ ...editing, max_uses: e.target.value })}
                  className="w-full rounded border p-3"
                />
              </label>
              <label className="text-sm text-gray-600">
                <span className="mb-1 block">Uses per customer</span>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={editing.per_user_limit}
                  onChange={(e) => setEditing({ ...editing, per_user_limit: e.target.value })}
                  className="w-full rounded border p-3"
                />
              </label>
            </>
          )}
          <div className="flex gap-3 md:col-span-3">
            <button
              type="submit"
              className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800"
            >
              Save changes
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded bg-gray-500 px-5 py-3 text-white"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {message && <p className="mb-3 text-green-700">{message}</p>}
      {error && <p className="mb-3 text-red-600">{error}</p>}

      <div className="rounded-lg bg-white p-5 shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950 text-amber-400">
              <tr>
                <th className="p-3">Promo</th>
                <th className="p-3">Type</th>
                <th className="p-3">Code</th>
                <th className="p-3">Discount</th>
                <th className="p-3">Valid until</th>
                <th className="p-3">Uses</th>
                <th className="p-3">Given away</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {promos.length === 0 && (
                <tr>
                  <td colSpan="9" className="p-4 text-center text-gray-500">
                    No promos yet.
                  </td>
                </tr>
              )}
              {promos.map((p) => {
                const active = Number(p.is_active) === 1;
                const expired = Number(p.expired) === 1;
                return (
                  <tr key={p.id} className="border-t align-top">
                    <td className="p-3">
                      <span className="font-medium">{p.name}</span>
                      {p.description && (
                        <span className="block text-xs text-gray-500">{p.description}</span>
                      )}
                    </td>
                    <td className="p-3">{KIND_LABELS[p.kind]}</td>
                    <td className="p-3 font-mono text-xs">{p.code || "-"}</td>
                    <td className="p-3">{Number(p.percent)}%</td>
                    <td className="p-3">
                      {p.valid_until ? formatDate(p.valid_until) : <span className="text-gray-500">No end date</span>}
                    </td>
                    <td className="p-3">
                      {p.uses}
                      {p.max_uses !== null && ` / ${p.max_uses}`}
                    </td>
                    <td className="p-3">{formatPeso(p.discount_given)}</td>
                    <td className="p-3">
                      <span
                        className={`rounded px-2 py-1 text-xs font-medium ${
                          !active
                            ? "bg-gray-200 text-gray-600"
                            : expired
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-green-100 text-green-800"
                        }`}
                      >
                        {!active ? "Off" : expired ? "Expired" : "Active"}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => startEdit(p)}
                          className="rounded bg-amber-500 px-3 py-1 text-white hover:bg-amber-600"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggle(p)}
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