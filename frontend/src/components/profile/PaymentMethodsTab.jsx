import { useEffect, useState } from "react";
import api from "../../services/api";

const PROVIDERS = ["GCash", "Maya", "Visa", "Mastercard", "BDO"];
const CARDS = ["Visa", "Mastercard"];

const numberLabel = {
  GCash: "GCash mobile number",
  Maya: "Maya mobile number",
  Visa: "Visa card number",
  Mastercard: "Mastercard number",
  BDO: "BDO account or card number"
};
const numberHint = {
  GCash: "09171234567",
  Maya: "09171234567",
  Visa: "16 digits",
  Mastercard: "16 digits",
  BDO: "10 to 16 digits"
};
const badge = {
  GCash: "bg-blue-100 text-blue-800",
  Maya: "bg-green-100 text-green-800",
  Visa: "bg-blue-100 text-blue-800",
  Mastercard: "bg-red-100 text-red-800",
  BDO: "bg-amber-100 text-amber-800"
};

// Turns "0829" into "08/29"
function formatExpiry(value) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

const emptyForm = { provider: "", number: "", expiry: "", nickname: "" };

export default function PaymentMethodsTab() {
  const [methods, setMethods] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadMethods() {
    try {
      const response = await api.get("/payment-methods");
      setMethods(response.data);
    } catch (err) {
      console.error("Failed to load payment methods:", err);
      setError("Unable to load your payment methods.");
    }
  }

  useEffect(() => {
    loadMethods();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    let next = value;
    if (name === "number") next = value.replace(/\D/g, "").slice(0, 16);
    if (name === "expiry") next = formatExpiry(value);
    setForm((previous) => ({ ...previous, [name]: next }));
  }

  async function handleAdd(event) {
    event.preventDefault();
    try {
      setSaving(true);
      setMessage("");
      setError("");
      const response = await api.post("/payment-methods", form);
      setMessage(response.data.message);
      setForm(emptyForm);
      await loadMethods();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save the payment method.");
    } finally {
      setSaving(false);
    }
  }

  async function makeDefault(method) {
    try {
      setMessage("");
      setError("");
      const response = await api.put(`/payment-methods/${method.id}/default`);
      setMessage(response.data.message);
      await loadMethods();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to change the default.");
    }
  }

  async function saveEdit() {
    try {
      setMessage("");
      setError("");
      const response = await api.put(`/payment-methods/${editing.id}`, {
        nickname: editing.nickname,
        expiry: editing.expiry
      });
      setMessage(response.data.message);
      setEditing(null);
      await loadMethods();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update the payment method.");
    }
  }

  async function removeMethod(method) {
    const confirmed = window.confirm(`Remove ${method.nickname}?`);
    if (!confirmed) return;

    try {
      setMessage("");
      setError("");
      const response = await api.delete(`/payment-methods/${method.id}`);
      setMessage(response.data.message);
      await loadMethods();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to remove the payment method.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded border-l-4 border-amber-400 bg-white p-4 text-sm text-gray-700 shadow">
        This is a demo. No real payments are made. Only the provider and the last 4
        digits are saved, and a full number or security code is never stored.
      </div>

      {message && <p className="text-green-700">{message}</p>}
      {error && <p className="text-red-600">{error}</p>}

      <section className="rounded-lg bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-semibold">Saved payment methods</h2>

        {methods.length === 0 && (
          <p className="text-gray-500">You haven't saved a payment method yet.</p>
        )}

        <div className="space-y-3">
          {methods.map((m) => (
            <div key={m.id} className="rounded border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 font-medium">
                    <span className={`rounded px-2 py-1 text-xs font-medium ${badge[m.provider]}`}>
                      {m.provider}
                    </span>
                    {m.nickname}
                    {Number(m.is_default) === 1 && (
                      <span className="rounded bg-amber-100 px-2 py-1 text-xs text-amber-800">
                        Default
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    •••• {m.last4}
                    {m.expiry && <span> • Expires {m.expiry}</span>}
                  </p>
                </div>

                <div className="flex gap-2">
                  {Number(m.is_default) !== 1 && (
                    <button
                      onClick={() => makeDefault(m)}
                      className="rounded bg-gray-200 px-3 py-1 text-sm hover:bg-gray-300"
                    >
                      Make default
                    </button>
                  )}
                  <button
                    onClick={() =>
                      setEditing({ id: m.id, nickname: m.nickname, expiry: m.expiry || "", card: CARDS.includes(m.provider) })
                    }
                    className="rounded bg-amber-500 px-3 py-1 text-sm text-white hover:bg-amber-600"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => removeMethod(m)}
                    className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
                  >
                    Remove
                  </button>
                </div>
              </div>

              {editing && editing.id === m.id && (
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  <input
                    value={editing.nickname}
                    onChange={(e) => setEditing({ ...editing, nickname: e.target.value })}
                    placeholder="Nickname"
                    maxLength={40}
                    className="rounded border p-3"
                  />
                  {editing.card && (
                    <input
                      value={editing.expiry}
                      onChange={(e) =>
                        setEditing({ ...editing, expiry: formatExpiry(e.target.value) })
                      }
                      placeholder="Expiry MM/YY"
                      className="rounded border p-3"
                    />
                  )}
                  <div className="flex gap-2">
                    <button
                      onClick={saveEdit}
                      className="rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditing(null)}
                      className="rounded bg-gray-500 px-4 py-2 text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <form
        onSubmit={handleAdd}
        autoComplete="off"
        className="grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-2"
      >
        <h2 className="text-xl font-semibold md:col-span-2">Add a payment method</h2>

        <select
          name="provider"
          value={form.provider}
          onChange={handleChange}
          required
          className="rounded border p-3"
        >
          <option value="">Select a provider</option>
          {PROVIDERS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <input
          name="number"
          value={form.number}
          onChange={handleChange}
          placeholder={form.provider ? `${numberLabel[form.provider]} (${numberHint[form.provider]})` : "Number"}
          inputMode="numeric"
          required
          autoComplete="off"
          className="rounded border p-3"
        />

        {CARDS.includes(form.provider) && (
          <input
            name="expiry"
            value={form.expiry}
            onChange={handleChange}
            placeholder="Expiry MM/YY"
            required
            autoComplete="off"
            className="rounded border p-3"
          />
        )}

        <input
          name="nickname"
          value={form.nickname}
          onChange={handleChange}
          placeholder="Nickname (optional), like My GCash"
          maxLength={40}
          className="rounded border p-3"
        />

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save payment method"}
          </button>
        </div>
      </form>
    </div>
  );
}