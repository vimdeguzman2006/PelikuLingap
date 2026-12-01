import { useEffect, useState } from "react";
import api from "../services/api";
import SeatPicker from "../components/SeatPicker";
import CashierNav from "../components/CashierNav";
import { RATING_MIN_AGE } from "../utils/rules";
import { formatTime, formatPeso, todayString } from "../utils/format";

const MAX_SEATS = 4;

function money(value) {
  return Math.round(value * 100) / 100;
}

export default function CounterTicketsPage() {
  const [date, setDate] = useState(todayString());
  const [showtimes, setShowtimes] = useState([]);
  const [showtime, setShowtime] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selected, setSelected] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [discounts, setDiscounts] = useState([]);
  const [discountKind, setDiscountKind] = useState("");
  const [idChecked, setIdChecked] = useState(false);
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

  // The counter discounts (senior, PWD, student) and their percentages
  useEffect(() => {
    async function loadDiscounts() {
      try {
        const response = await api.get("/promos/public");
        setDiscounts(response.data.discounts);
      } catch (err) {
        console.error("Failed to load discounts:", err);
      }
    }
    loadDiscounts();
  }, []);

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
    setDiscountKind("");
    setIdChecked(false);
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
        customer_name: customerName.trim() || "Walk-in",
        id_checked: idChecked,
        discount_kind: discountKind || undefined
      });

      const saved = Number(response.data.discount_amount) > 0
        ? ` ${response.data.promo_label}, saved ${formatPeso(response.data.discount_amount)}.`
        : "";
      setMessage(
        `Sold! Reference ${response.data.reference_code}, collect ${formatPeso(response.data.total_amount)} in cash.${saved}`
      );
      setSelected([]);
      setCustomerName("");
      setDiscountKind("");
      setIdChecked(false);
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

  const isPromoShowtime = Boolean(showtime?.promo_label);
  const chosenDiscount = discounts.find((d) => d.kind === discountKind);
  const subtotal = showtime ? Number(showtime.price) * selected.length : 0;
  const discountAmount = chosenDiscount
    ? money((subtotal * Number(chosenDiscount.percent)) / 100)
    : 0;
  const total = money(subtotal - discountAmount);

  // R-16 and R-18 films, and every discount, need the cashier to check the customer's ID
  const ratingNeedsId = showtime && (RATING_MIN_AGE[showtime.rating] ?? 0) >= 16;
  const needsId = ratingNeedsId || Boolean(discountKind);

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
                    <p className="font-semibold">
                      {s.title}
                      {s.rating && (
                        <span className="ml-2 text-xs font-normal text-gray-500">
                          ({s.rating})
                        </span>
                      )}
                    </p>
                    <p>
                      {formatTime(s.show_time)} • {s.hall_name} •{" "}
                      {s.regular_price && (
                        <span className="mr-1 text-gray-400 line-through">
                          {formatPeso(s.regular_price)}
                        </span>
                      )}
                      {formatPeso(s.price)}
                    </p>
                    {s.promo_label && (
                      <p className="mt-1 inline-block rounded bg-amber-100 px-1 text-xs text-amber-800">
                        {s.promo_label}
                      </p>
                    )}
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

                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Customer name (optional)"
                    className="mt-4 w-full rounded border p-3"
                  />

                  {/* Discount menu */}
                  <div className="mt-4">
                    <label className="mb-1 block text-sm font-medium">Discount</label>
                    <select
                      value={discountKind}
                      onChange={(e) => {
                        setDiscountKind(e.target.value);
                        setIdChecked(false);
                      }}
                      disabled={isPromoShowtime}
                      className="w-full rounded border p-3 disabled:opacity-60"
                    >
                      <option value="">No discount</option>
                      {discounts.map((d) => (
                        <option key={d.kind} value={d.kind}>
                          {d.name} ({Number(d.percent)}% off)
                        </option>
                      ))}
                    </select>
                    {isPromoShowtime && (
                      <p className="mt-1 text-xs text-gray-500">
                        Promo priced showtimes can't be combined with another discount.
                      </p>
                    )}
                  </div>

                  {needsId && (
                    <label className="mt-4 flex items-start gap-2 rounded border border-amber-400 p-3 text-sm">
                      <input
                        type="checkbox"
                        checked={idChecked}
                        onChange={(e) => setIdChecked(e.target.checked)}
                        className="mt-1"
                      />
                      <span>
                        {ratingNeedsId && `This film is rated ${showtime.rating}. `}
                        {discountKind && `A discount was chosen. `}
                        I checked the customer's valid ID.
                      </span>
                    </label>
                  )}

                  <div className="mt-4 space-y-1 border-t pt-3">
                    <p className="flex justify-between text-gray-700">
                      <span>Subtotal</span>
                      <span>{formatPeso(subtotal)}</span>
                    </p>
                    {discountAmount > 0 && (
                      <p className="flex justify-between text-green-700">
                        <span>{chosenDiscount.name} discount</span>
                        <span>-{formatPeso(discountAmount)}</span>
                      </p>
                    )}
                    <p className="flex justify-between text-xl font-bold">
                      <span>Total</span>
                      <span>{formatPeso(total)}</span>
                    </p>
                  </div>

                  {error && <p className="mt-3 text-red-600">{error}</p>}
                  {message && <p className="mt-3 text-green-700">{message}</p>}

                  <button
                    onClick={handleConfirm}
                    disabled={selected.length === 0 || saving || (needsId && !idChecked)}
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