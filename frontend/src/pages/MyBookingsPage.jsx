import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { formatDate, formatTime, formatPeso } from "../utils/format";

export default function MyBookingsPage() {
  const [reservations, setReservations] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadReservations() {
      try {
        const response = await api.get("/reservations/mine");
        setReservations(response.data);
      } catch (err) {
        console.error("Failed to load reservations:", err);
        setError("Unable to load your bookings.");
      } finally {
        setLoading(false);
      }
    }
    loadReservations();
  }, []);

  const filtered = reservations.filter(
    (r) => statusFilter === "" || r.status === statusFilter
  );

  return (
    <main className="mx-auto max-w-4xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-3xl font-bold">My Bookings</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border bg-white p-2"
        >
          <option value="">All</option>
          <option value="Booked">Booked</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      <div className="mb-6 rounded border-l-4 border-amber-400 bg-white p-4 text-sm text-gray-700 shadow">
        Bookings are non-refundable and can't be cancelled online. A refund is only
        given if the theater cancels the screening. To ask about rescheduling, contact
        customer service at least 24 hours before the showtime.{" "}
        <Link to="/terms" className="text-red-700 underline">Read the terms</Link>
      </div>

      {loading && <p>Loading...</p>}
      {error && <p className="mb-3 text-red-600">{error}</p>}

      {!loading && filtered.length === 0 && (
        statusFilter === "Cancelled" ? (
          <p className="text-gray-600">No cancelled bookings yet.</p>
        ) : (
          <p className="text-gray-600">
            No bookings yet.{" "}
            <Link to="/" className="text-red-700 underline">Browse films</Link>
          </p>
        )
      )}

      <div className="space-y-4">
        {filtered.map((r) => (
          <article key={r.id} className="rounded-lg bg-white p-5 shadow">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">{r.title}</h2>
                <p className="text-gray-600">
                  {formatDate(r.show_date)} • {formatTime(r.show_time)} • {r.hall_name}
                </p>
                <p className="mt-1">
                  Seats: <span className="font-semibold">{r.seats || "None"}</span>
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Reservation #{r.id} • {formatPeso(r.total_amount)}
                </p>
              </div>

              <span
                className={`inline-block rounded px-2 py-1 text-xs font-medium ${
                  r.status === "Booked"
                    ? "bg-green-100 text-green-800"
                    : "bg-gray-200 text-gray-600"
                }`}
              >
                {r.status}
              </span>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}