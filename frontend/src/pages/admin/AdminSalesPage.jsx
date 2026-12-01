
import { useEffect, useState } from "react";
import api from "../../services/api";
import { formatDate, formatTime, formatPeso } from "../../utils/format";

export default function AdminSalesPage() {
  const [sales, setSales] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [saleDate, setSaleDate] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadSales() {
    try {
      const response = await api.get("/sales");
      setSales(response.data);
    } catch (err) {
      console.error("Failed to load sales:", err);
      setError("Unable to load snack sales.");
    }
  }

  useEffect(() => {
    loadSales();
  }, []);

  async function handleCancel(sale) {
    const reason = window.prompt(
      `Why is sale ${sale.reference_code || "#" + sale.id} (${formatPeso(sale.total_amount)}) being cancelled? The items go back to stock and this is saved in the activity log.`
    );
    if (reason === null) return;
    if (reason.trim().length < 3) {
      setError("Please enter a reason of at least 3 characters.");
      return;
    }

    try {
      setError("");
      setMessage("");
      await api.put(`/sales/${sale.id}/cancel`, { reason: reason.trim() });
      setMessage("Sale cancelled. Items returned to stock.");
      await loadSales();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to cancel the sale.");
    }
  }

  const filtered = sales.filter(
    (s) =>
      `${s.reference_code || ""} ${s.items} ${s.cashier_name}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === "" || s.status === status) &&
      (saleDate === "" || s.created_at.slice(0, 10) === saleDate)
  );

  // Cancelled sales don't count toward the total
  const total = filtered
    .filter((s) => s.status === "Completed")
    .reduce((sum, s) => sum + Number(s.total_amount), 0);

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Snack Sales</h1>

      {error && <p className="mb-3 text-red-600">{error}</p>}
      {message && <p className="mb-3 text-green-700">{message}</p>}

      <div className="rounded-lg bg-white p-5 shadow">
        <div className="mb-4 grid gap-3 md:grid-cols-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, item or cashier..."
            className="rounded border p-3"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <input
            type="date"
            value={saleDate}
            onChange={(e) => setSaleDate(e.target.value)}
            className="rounded border p-3"
          />
          <button
            onClick={() => {
              setSearch("");
              setStatus("");
              setSaleDate("");
            }}
            className="rounded bg-gray-200 p-3 hover:bg-gray-300"
          >
            Clear Filters
          </button>
        </div>

        <p className="mb-3 text-sm text-gray-500">
          Showing {filtered.length} of {sales.length} sales
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950 text-amber-400">
              <tr>
                <th className="p-3">Reference</th>
                <th className="p-3">Date</th>
                <th className="p-3">Items</th>
                <th className="p-3">Cashier</th>
                <th className="p-3">Total</th>
                <th className="p-3">Status</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" className="p-4 text-center text-gray-500">
                    No snack sales found.
                  </td>
                </tr>
              )}
              {filtered.map((s) => (
                <tr key={s.id} className="border-t">
                  <td className="p-3 whitespace-nowrap font-mono text-xs">
                    {s.reference_code || `#${s.id}`}
                  </td>
                  <td className="p-3">
                    {formatDate(s.created_at.slice(0, 10))}
                    <br />
                    <span className="text-gray-500">
                      {formatTime(s.created_at.slice(11))}
                    </span>
                  </td>
                  <td className="p-3">{s.items}</td>
                  <td className="p-3">{s.cashier_name}</td>
                  <td className="p-3">{formatPeso(s.total_amount)}</td>
                  <td className="p-3">
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium ${
                        s.status === "Completed"
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="p-3">
                    {s.status === "Completed" &&
                      (Number(s.can_cancel) === 1 ? (
                        <button
                          onClick={() => handleCancel(s)}
                          className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                        >
                          Cancel
                        </button>
                      ) : (
                        <span
                          title="Only sales made today can be cancelled"
                          className="rounded bg-gray-100 px-3 py-1 text-gray-500"
                        >
                          Locked
                        </span>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-right text-lg font-bold">
          Completed total: {formatPeso(total)}
        </p>
      </div>
    </div>
  );
}