
import { useEffect, useState } from "react";
import api from "../../services/api";
import { formatDate, formatTime, formatPeso } from "../../utils/format";

export default function AdminReservationsPage() {
  const [reservations, setReservations] = useState([]);
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState("");
  const [status, setStatus] = useState("");
  const [showDate, setShowDate] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadReservations() {
    try {
      const response = await api.get("/reservations");
      setReservations(response.data);
    } catch (err) {
      console.error("Failed to load reservations:", err);
      setError("Unable to load reservations.");
    }
  }

  useEffect(() => {
    loadReservations();
  }, []);

  async function handleCancel(reservation) {
    const reason = window.prompt(
      `Why is reservation ${reservation.reference_code || "#" + reservation.id} for ${reservation.customer_name} being cancelled? This is saved in the activity log.`
    );
    if (reason === null) return;
    if (reason.trim().length < 3) {
      setError("Please enter a reason of at least 3 characters.");
      return;
    }

    try {
      setError("");
      setMessage("");
      await api.put(`/reservations/${reservation.id}/cancel`, { reason: reason.trim() });
      setMessage("Reservation cancelled.");
      await loadReservations();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to cancel.");
    }
  }

  const filtered = reservations.filter(
    (r) =>
      `${r.reference_code || ""} ${r.customer_name || ""} ${r.title}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (channel === "" || r.channel === channel) &&
      (status === "" || r.status === status) &&
      (showDate === "" || r.show_date === showDate)
  );

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Reservations</h1>

      {error && <p className="mb-3 text-red-600">{error}</p>}
      {message && <p className="mb-3 text-green-700">{message}</p>}

      <div className="rounded-lg bg-white p-5 shadow">
        <div className="mb-4 grid gap-3 md:grid-cols-5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, customer or film..."
            className="rounded border p-3"
          />
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Channels</option>
            <option value="Online">Online</option>
            <option value="Counter">Counter</option>
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Statuses</option>
            <option value="Booked">Booked</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <input
            type="date"
            value={showDate}
            onChange={(e) => setShowDate(e.target.value)}
            className="rounded border p-3"
          />
          <button
            onClick={() => {
              setSearch("");
              setChannel("");
              setStatus("");
              setShowDate("");
            }}
            className="rounded bg-gray-200 p-3 hover:bg-gray-300"
          >
            Clear Filters
          </button>
        </div>

        <p className="mb-3 text-sm text-gray-500">
          Showing {filtered.length} of {reservations.length} reservations
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950 text-amber-400">
              <tr>
                <th className="p-3">Reference</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Channel</th>
                <th className="p-3">Film</th>
                <th className="p-3">Show</th>
                <th className="p-3">Seats</th>
                <th className="p-3">Total</th>
                <th className="p-3">Payment</th>
                <th className="p-3">Sold by</th>
                <th className="p-3">Booked on</th>
                <th className="p-3">Status</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="12" className="p-4 text-center text-gray-500">
                    No reservations found.
                  </td>
                </tr>
              )}
              {filtered.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="p-3 whitespace-nowrap font-mono text-xs">
                    {r.reference_code || `#${r.id}`}
                  </td>
                  <td className="p-3">{r.customer_name}</td>
                  <td className="p-3">
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium ${
                        r.channel === "Online"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {r.channel}
                    </span>
                  </td>
                  <td className="p-3">{r.title}</td>
                  <td className="p-3">
                    {formatDate(r.show_date)} {formatTime(r.show_time)}
                    <br />
                    <span className="text-gray-500">{r.hall_name}</span>
                  </td>
                  <td className="p-3">{r.seats || "-"}</td>
                  <td className="p-3">{formatPeso(r.total_amount)}</td>
                  <td className="p-3">
                    {r.payment_method || "-"}
                    {r.payment_last4 && (
                      <span className="text-gray-500"> ••••{r.payment_last4}</span>
                    )}
                  </td>
                  <td className="p-3">{r.sold_by_name || "Online"}</td>
                  <td className="p-3">
                    {formatDate(r.created_at.slice(0, 10))}
                    <br />
                    <span className="text-gray-500">{formatTime(r.created_at.slice(11))}</span>
                  </td>
                  <td className="p-3">
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium ${
                        r.status === "Booked"
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {r.status}
                    </span>
                    {r.checked_in_at && (
                      <span className="mt-1 block text-xs text-blue-700">
                        Checked in {formatTime(r.checked_in_at.slice(11))}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    {r.status === "Booked" &&
                      (Number(r.can_cancel) === 1 ? (
                        <button
                          onClick={() => handleCancel(r)}
                          className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                        >
                          Cancel
                        </button>
                      ) : (
                        <span className="rounded bg-gray-100 px-3 py-1 text-gray-500">
                          Ended
                        </span>
                      ))}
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