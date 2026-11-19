import { useEffect, useState } from "react";
import api from "../services/api";
import SeatPicker from "../components/SeatPicker";
import CashierNav from "../components/CashierNav";
import { formatTime, formatPeso, todayString } from "../utils/format";

const MAX_SEATS = 4;

export default function CounterTicketsPage() {
  const [date, setDate] = useState(todayString());
  const [showtimes, setShowtimes] = useState([]);
  const [showtime, setShowtime] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selected, setSelected] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadShowtimes() {
    try {
      const response = await api.get("/showtimes", { params: { date } });
      setShowtimes(response.data);
    } catch (err) {
      console.error("Failed to load showtimes:", err);
      setError("Unable to load showtimes.");
    }
  }

  async function loadSeats(showtimeId) {
    try {
      const response = await api.get(`/showtimes/${showtimeId}/seats`);
      setSeats(response.data);
      return response.data;
    } catch (err) {
      console.error("Failed to load seats:", err);
      setError("Unable to load seats.");
      return null;
    }
  }

  // Reload the list whenever the date changes
  useEffect(() => {
    setShowtime(null);
    setSeats([]);
    setSelected([]);
    loadShowtimes();
  }, [date]);

  async function handlePickShowtime(s) {
    setShowtime(s);
    setSelected([]);
    setError("");
    setMessage("");
    await loadSeats(s.id);
  }

  function toggleSeat(seatId) {
    setError("");
    setMessage("");

    if (selected.includes(seatId)) {
      setSelected(selected.filter((id) => id !== seatId));
    } else if (selected.length >= MAX_SEATS) {
      setError(`You can sell up to ${MAX_SEATS} seats at a time.`);
    } else {
      setSelected([...selected, seatId]);
    }
  }

  async function handleConfirm() {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await api.post("/reservations", {
        showtime_id: showtime.id,
        seat_ids: selected,
        customer_name: customerName.trim() || "Walk-in"
      });

      setMessage(
        `Sold! Reservation #${response.data.id}, collect ${formatPeso(response.data.total_amount)}.`
      );
      setSelected([]);
      setCustomerName("");
      await loadSeats(showtime.id);
      await loadShowtimes();
    } catch (err) {
      const freshSeats = await loadSeats(showtime.id);

      if (err.response?.status === 409 && freshSeats) {
        const takenNow = freshSeats.filter(
          (seat) => selected.includes(seat.id) && seat.is_taken
        );
        const takenIds = takenNow.map((seat) => seat.id);
        const labels = takenNow.map((seat) => `${seat.row_label}${seat.seat_number}`);

        if (takenNow.length > 0) {
          setSelected(selected.filter((id) => !takenIds.includes(id)));
          setError(
            takenNow.length === 1
              ? `Seat ${labels[0]} was just taken.`
              : `Seats ${labels.join(", ")} were just taken.`
          );
        } else {
          setError(err.response.data.message);
        }
      } else {
        setError(err.response?.data?.message || "Unable to sell tickets.");
      }
    } finally {
      setSaving(false);
    }
  }

  // Hide shows that already started (today only)
  const nowTime = new Date().toTimeString().slice(0, 8);
  const hasStarted = (s) => date === todayString() && s.show_time < nowTime;

  const selectedLabels = seats
    .filter((seat) => selected.includes(seat.id))
    .map((seat) => `${seat.row_label}${seat.seat_number}`)
    .join(", ");

  const total = showtime ? Number(showtime.price) * selected.length : 0;

  return (
    <div>
      <CashierNav />
      <main className="mx-auto max-w-6xl p-6">
        <h1 className="mb-4 text-3xl font-bold">Sell Tickets</h1>

        <div className="grid gap-6 md:grid-cols-[320px_1fr]">
          <section className="h-fit rounded-lg bg-white p-4 shadow">
            <label className="mb-1 block text-sm font-medium">Show date</label>
            <input
              type="date"
              value={date}
              min={todayString()}
              onChange={(e) => setDate(e.target.value)}
              className="mb-4 w-full rounded border p-2"
            />

            {showtimes.length === 0 && (
              <p className="text-sm text-gray-500">No showtimes on this date.</p>
            )}

            <div className="space-y-2">
              {showtimes.map((s) => {
                const seatsLeft = s.capacity - s.seats_taken;
                const unavailable = hasStarted(s) || seatsLeft === 0;
                const isChosen = showtime?.id === s.id;

                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={unavailable}
                    onClick={() => handlePickShowtime(s)}
                    className={`w-full rounded border p-3 text-left text-sm ${
                      isChosen
                        ? "border-red-700 bg-red-50"
                        : "hover:border-red-700"
                    } ${unavailable ? "cursor-not-allowed bg-gray-100 text-gray-400" : ""}`}
                  >
                    <p className="font-semibold">{s.title}</p>
                    <p>
                      {formatTime(s.show_time)} • {s.hall_name} • {formatPeso(s.price)}
                    </p>
                    <p className="text-xs">
                      {hasStarted(s)
                        ? "Already started"
                        : seatsLeft === 0
                        ? "Sold out"
                        : `${seatsLeft} seats left`}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            {!showtime ? (
              <div className="rounded-lg bg-white p-6 text-gray-500 shadow">
                Choose a showtime to see its seats.
              </div>
            ) : (
              <>
                <div className="mb-4 rounded-lg bg-white p-4 shadow">
                  <h2 className="text-xl font-bold">{showtime.title}</h2>
                  <p className="text-gray-600">
                    {formatTime(showtime.show_time)} • {showtime.hall_name} •{" "}
                    {formatPeso(showtime.price)} per seat
                  </p>
                </div>

                <div className="rounded-lg bg-white p-6 shadow">
                  <SeatPicker seats={seats} selected={selected} onToggle={toggleSeat} />
                </div>

                <div className="mt-4 rounded-lg bg-white p-6 shadow">
                  <h3 className="mb-2 font-bold">
                    Seats ({selected.length}/{MAX_SEATS})
                  </h3>
                  <p className="text-gray-700">
                    {selected.length === 0 ? "No seats selected yet." : selectedLabels}
                  </p>
                  <p className="mt-2 text-xl font-bold">Total: {formatPeso(total)}</p>

                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Customer name (optional)"
                    className="mt-4 w-full rounded border p-3"
                  />

                  {error && <p className="mt-3 text-red-600">{error}</p>}
                  {message && <p className="mt-3 text-green-700">{message}</p>}

                  <button
                    onClick={handleConfirm}
                    disabled={selected.length === 0 || saving}
                    className="mt-4 rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    {saving ? "Processing..." : "Confirm Sale"}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}