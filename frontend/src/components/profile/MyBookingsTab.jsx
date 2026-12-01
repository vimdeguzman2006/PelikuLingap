import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import api from "../../services/api";
import { formatDate, formatTime, formatPeso } from "../../utils/format";

export default function MyBookingsTab() {
  const [reservations, setReservations] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState(null);

  useEffect(() => {
    async function loadReservations() {
      try {
        const response = await api.get("/reservations/mine");
        setReservations(response.data);
      } catch (err) {
        console.error("Failed to load reservations:", err);
        setNote({ ok: false, text: "Unable to load your bookings." });
      } finally {
        setLoading(false);
      }
    }
    loadReservations();
  }, []);

  async function handleResend(reservation) {
    try {
      setNote(null);
      const response = await api.post(`/reservations/${reservation.id}/resend-email`);
      setNote({ ok: true, text: response.data.message });
    } catch (err) {
      setNote({ ok: false, text: err.response?.data?.message || "Unable to send the email." });
    }
  }

  const filtered = reservations.filter(
    (r) => statusFilter === "" || r.status === statusFilter
  );

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">My tickets</h2>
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

      {note && (
        <p className={`mb-4 ${note.ok ? "text-green-700" : "text-red-600"}`}>{note.text}</p>
      )}
      {loading && <p>Loading...</p>}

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
        {filtered.map((r) => {
          const booked = r.status === "Booked";
          const upcoming = Number(r.can_cancel) === 1;
          const used = Boolean(r.checked_in_at);
          const showQr = booked && upcoming && !used;

          return (
            <article key={r.id} className="rounded-lg bg-white p-5 shadow">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-[220px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold">{r.title}</h3>
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium ${
                        booked
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {r.status}
                    </span>
                    {used && (
                      <span className="rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
                        Checked in
                      </span>
                    )}
                    {booked && !upcoming && !used && (
                      <span className="rounded bg-gray-200 px-2 py-1 text-xs text-gray-600">
                        Show ended
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-gray-600">
                    {formatDate(r.show_date)} • {formatTime(r.show_time)} • {r.hall_name}
                  </p>
                  <p className="mt-1">
                    Seats: <span className="font-semibold">{r.seats || "None"}</span>
                  </p>
                  <p className="mt-1 font-mono text-sm text-amber-700">
                    {r.reference_code || `#${r.id}`}
                  </p>
                  <p className="text-sm text-gray-500">
                    {formatPeso(r.total_amount)}
                    {r.payment_method && (
                      <span>
                        {" "}• Paid with {r.payment_method}
                        {r.payment_last4 && ` ••••${r.payment_last4}`}
                      </span>
                    )}
                  </p>
                  {r.promo_label && Number(r.discount_amount) > 0 && (
                    <p className="text-sm text-green-700">
                      {r.promo_label}. You saved {formatPeso(r.discount_amount)}.
                    </p>
                  )}
                </div>

                {showQr && (
                  <div className="text-center">
                    <div className="inline-block rounded-lg bg-white p-3">
                      <QRCodeSVG value={r.reference_code} size={112} />
                    </div>
                    <p className="mt-1 text-xs text-gray-500">Show this at the entrance</p>
                    <button
                      onClick={() => handleResend(r)}
                      className="mt-2 text-xs text-red-700 underline"
                    >
                      Email me this ticket
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}