import { useEffect, useState } from "react";
import api from "../../services/api";

const emptyForm = { total_rows: "", seats_per_row: "" };

export default function AdminHallsPage() {
  const [halls, setHalls] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadHalls() {
    try {
      const response = await api.get("/halls");
      setHalls(response.data);
    } catch (err) {
      console.error("Failed to load halls:", err);
      setError("Unable to load cinema halls.");
    }
  }

  useEffect(() => {
    loadHalls();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  // The next hall is named after the last one: Cinema 7, Cinema 8, and so on
  const nextNumber =
    halls.length > 0 ? Math.max(...halls.map((hall) => hall.id)) + 1 : 1;

  async function handleSave(event) {
    event.preventDefault();
    try {
      setSaving(true);
      setMessage("");
      setError("");

      await api.post("/halls", {
        total_rows: Number(form.total_rows),
        seats_per_row: Number(form.seats_per_row)
      });

      setMessage(`Cinema ${nextNumber} saved. Its seats were created.`);
      setForm(emptyForm);
      await loadHalls();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save the cinema hall.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(hall) {
    const confirmed = window.confirm(`Delete ${hall.name} and all its seats?`);
    if (!confirmed) return;

    try {
      setMessage("");
      setError("");
      await api.delete(`/halls/${hall.id}`);
      setMessage("Cinema hall deleted successfully.");
      await loadHalls();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete the cinema hall.");
    }
  }

  const filteredHalls = halls.filter((hall) =>
    hall.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Cinema Halls</h1>

      <form
        onSubmit={handleSave}
        className="mb-8 grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-2"
      >
        <div className="md:col-span-2">
          <h2 className="text-xl font-semibold">Add New Cinema Hall</h2>
          <p className="mt-1 text-sm text-gray-500">
            It will be created as <span className="font-semibold">Cinema {nextNumber}</span>.
          </p>
        </div>

        <input
          name="total_rows"
          type="number"
          min="1"
          max="20"
          value={form.total_rows}
          onChange={handleChange}
          placeholder="Rows (1 to 20)"
          required
          className="rounded border p-3"
        />
        <input
          name="seats_per_row"
          type="number"
          min="1"
          max="20"
          value={form.seats_per_row}
          onChange={handleChange}
          placeholder="Seats per row (1 to 20)"
          required
          className="rounded border p-3"
        />

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Cinema Hall"}
          </button>
        </div>

        {message && <p className="text-green-700 md:col-span-2">{message}</p>}
        {error && <p className="text-red-600 md:col-span-2">{error}</p>}
      </form>

      <div className="rounded-lg bg-white p-5 shadow">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search cinema halls..."
          className="mb-4 w-full rounded border p-3 md:w-1/3"
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950 text-amber-400">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Name</th>
                <th className="p-3">Rows</th>
                <th className="p-3">Seats per row</th>
                <th className="p-3">Total seats</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredHalls.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-4 text-center text-gray-500">
                    No cinema halls found.
                  </td>
                </tr>
              )}
              {filteredHalls.map((hall) => (
                <tr key={hall.id} className="border-t">
                  <td className="p-3">{hall.id}</td>
                  <td className="p-3 font-medium">{hall.name}</td>
                  <td className="p-3">{hall.total_rows}</td>
                  <td className="p-3">{hall.seats_per_row}</td>
                  <td className="p-3">{hall.seat_count}</td>
                  <td className="p-3">
                    <button
                      onClick={() => handleDelete(hall)}
                      className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                    >
                      Delete
                    </button>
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