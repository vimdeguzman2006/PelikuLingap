import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import SeatPicker from "../components/SeatPicker";
import { canWatch, isExpired, RATING_MIN_AGE } from "../utils/rules";
import { formatDate, formatTime, formatPeso } from "../utils/format";

const MAX_SEATS = 4;

export default function BookingPage() {
  const { showtimeId } = useParams();
  const { user } = useAuth();

  const [showtime, setShowtime] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selected, setSelected] = useState([]);
  const [methods, setMethods] = useState([]);
  const [methodId, setMethodId] = useState(null);
  const [codeInput, setCodeInput] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [promo, setPromo] = useState(null);
  const [promoError, setPromoError] = useState("");
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      const showtimeResponse = await api.get(`/showtimes/${showtimeId}`);
      setShowtime(showtimeResponse.data);

      const seatsResponse = await api.get(`/showtimes/${showtimeId}/seats`);
      setSeats(seatsResponse.data);
      return seatsResponse.data;
    } catch (err) {
      console.error("Failed to load booking page:", err);
      setError("Unable to load this showtime.");
      return null;
    }
  }

  useEffect(() => {
    loadData();
  }, [showtimeId]);

  useEffect(() => {
    async function loadMethods() {
      try {
        const response = await api.get("/payment-methods");
        setMethods(response.data);
        const usable = response.data.filter((m) => !isExpired(m.expiry));
        const preferred = usable.find((m) => Number(m.is_default) === 1) || usable[0];
        if (preferred) setMethodId(preferred.id);
      } catch (err) {
        console.error("Failed to load payment methods:", err);
      }
    }
    loadMethods();
  }, []);

  // Whenever the seats or the applied code change, ask the server what the discount is
  useEffect(() => {
    let cancelled = false;

    async function checkPromo() {
      if (!appliedCode || selected.length === 0) {
        setPromo(null);
        return;
      }
      try {
        const response = await api.post("/promos/check", {
          showtime_id: Number(showtimeId),
          seat_count: selected.length,
          code: appliedCode
        });
        if (!cancelled) {
          setPromo(response.data);
          setPromoError("");
        }
      } catch (err) {
        if (!cancelled) {
          setPromo(null);
          setPromoError(err.response?.data?.message || "Unable to check the promo code.");
          setAppliedCode("");
        }
      }
    }

    checkPromo();
    return () => {
      cancelled = true;
    };
  }, [appliedCode, selected.length, showtimeId]);

  function toggleSeat(seatId) {
    setError("");
    setReceipt(null);

    if (selected.includes(seatId)) {
      setSelected(selected.filter((id) => id !== seatId));
    } else if (selected.length >= MAX_SEATS) {
      setError(`You can book up to ${MAX_SEATS} seats at a time.`);
    } else {
      setSelected([...selected, seatId]);
    }
  }

  function applyCode(event) {
    event.preventDefault();
    setPromoError("");
    if (selected.length === 0) {
      setPromoError("Choose your seats first, then apply the code.");
      return;
    }
    setAppliedCode(codeInput.trim().toUpperCase());
  }

  function removeCode() {
    setAppliedCode("");
    setPromo(null);
    setPromoError("");
    setCodeInput("");
  }

  async function handleConfirm() {
    const seatLabels = seats
      .filter((seat) => selected.includes(seat.id))
      .map((seat) => `${seat.row_label}${seat.seat_number}`)
      .join(", ");
    const method = methods.find((m) => m.id === methodId);

    try {
      setSaving(true);
      setError("");
      setReceipt(null);

      const response = await api.post("/reservations", {
        showtime_id: Number(showtimeId),
        seat_ids: selected,
        payment_method_id: methodId,
        promo_code: appliedCode || undefined
      });

      setReceipt({
        reference_code: response.data.reference_code,
        subtotal: response.data.subtotal_amount,
        discount: response.data.discount_amount,
        promo_label: response.data.promo_label,
        total: response.data.total_amount,
        seats: seatLabels,
        paidWith: method ? `${method.provider} ending ${method.last4}` : response.data.payment_method
      });
      setSelected([]);
      removeCode();
      await loadData();
    } catch (err) {
      const freshSeats = await loadData();

      if (err.response?.status === 409 && freshSeats) {
        // Find which of YOUR selected seats were just taken by someone else
        const takenNow = freshSeats.filter(
          (seat) => selected.includes(seat.id) && seat.is_taken
        );
        const takenIds = takenNow.map((seat) => seat.id);
        const labels = takenNow.map((seat) => `${seat.row_label}${seat.seat_number}`);

        if (takenNow.length > 0) {
          // Keep the seats that are still free selected
          setSelected(selected.filter((id) => !takenIds.includes(id)));

          if (takenNow.length === 1) {
            setError(`Seat ${labels[0]} was just taken.`);
          } else {
            setError(`Seats ${labels.join(", ")} were just taken.`);
          }
        } else {
          setError(err.response.data.message);
        }
      } else {
        setError(err.response?.data?.message || "Unable to book seats.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (!showtime) {
    return error
      ? <p className="p-8 text-red-600">{error}</p>
      : <p className="p-8">Loading...</p>;
  }

  const minAge = RATING_MIN_AGE[showtime.rating] ?? 0;
  const allowed = canWatch(showtime.rating, user?.birth_date, showtime.show_date);
  const isPromoShowtime = Boolean(showtime.promo_label);

  const selectedLabels = seats
    .filter((seat) => selected.includes(seat.id))
    .map((seat) => `${seat.row_label}${seat.seat_number}`)
    .join(", ");

  const subtotal = Number(showtime.price) * selected.length;
  const discount = promo ? Number(promo.discount_amount) : 0;
  const total = promo ? Number(promo.total_amount) : subtotal;

  return (
    <main className="mx-auto max-w-4xl p-6">
      <Link to={`/films/${showtime.film_id}`} className="text-sm text-red-700 underline">
        Back to film
      </Link>

      <div className="mt-3 rounded-lg bg-white p-6 shadow">
        <h1 className="text-2xl font-bold">
          {showtime.title}{" "}
          <span className="ml-2 rounded bg-amber-100 px-2 py-1 align-middle font-sans text-xs text-amber-800">
            {showtime.rating}
          </span>
        </h1>
        <p className="mt-1 text-gray-600">
          {formatDate(showtime.show_date)} • {formatTime(showtime.show_time)} •{" "}
          {showtime.hall_name} •{" "}
          {showtime.regular_price && (
            <span className="mr-1 text-gray-400 line-through">
              {formatPeso(showtime.regular_price)}
            </span>
          )}
          {formatPeso(showtime.price)} per seat
        </p>
        {isPromoShowtime && (
          <p className="mt-2 inline-block rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800">
            {showtime.promo_label}
          </p>
        )}
      </div>

      {!allowed && (
        <div className="mt-6 rounded border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-800">
          This film is rated {showtime.rating}. You must be {minAge} or older on the show
          date to book it.
        </div>
      )}

      <div className="mt-6 rounded-lg bg-white p-6 shadow">
        <SeatPicker seats={seats} selected={selected} onToggle={toggleSeat} />
      </div>

      <div className="mt-6 rounded-lg bg-white p-6 shadow">
        <h2 className="mb-2 text-lg font-bold">
          Your seats ({selected.length}/{MAX_SEATS})
        </h2>
        <p className="text-gray-700">
          {selected.length === 0 ? "No seats selected yet." : selectedLabels}
        </p>

        {/* Promo code */}
        <div className="mt-5">
          <h3 className="mb-2 font-semibold">Promo code</h3>
          {isPromoShowtime ? (
            <p className="text-sm text-gray-500">
              This is a promo priced showtime, so promo codes can't be added.
            </p>
          ) : promo ? (
            <div className="flex flex-wrap items-center gap-3 rounded border border-green-600 p-3 text-sm">
              <span className="text-green-700">
                {promo.label} applied. You save {formatPeso(promo.discount_amount)}.
              </span>
              <button
                type="button"
                onClick={removeCode}
                className="text-red-700 underline"
              >
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={applyCode} className="flex gap-2">
              <input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                placeholder="Enter a code"
                maxLength={20}
                className="w-full max-w-xs rounded border p-3 font-mono"
              />
              <button
                type="submit"
                disabled={!codeInput}
                className="rounded bg-gray-200 px-4 py-3 hover:bg-gray-300 disabled:opacity-50"
              >
                Apply
              </button>
            </form>
          )}
          {promoError && <p className="mt-2 text-sm text-red-600">{promoError}</p>}
        </div>

        {/* Price breakdown */}
        <div className="mt-5 space-y-1 border-t pt-4">
          <p className="flex justify-between text-gray-700">
            <span>Subtotal</span>
            <span>{formatPeso(subtotal)}</span>
          </p>
          {discount > 0 && (
            <p className="flex justify-between text-green-700">
              <span>Discount</span>
              <span>-{formatPeso(discount)}</span>
            </p>
          )}
          <p className="flex justify-between text-xl font-bold">
            <span>Total</span>
            <span>{formatPeso(total)}</span>
          </p>
        </div>

        <h2 className="mb-2 mt-6 text-lg font-bold">Payment</h2>
        {methods.length === 0 ? (
          <p className="text-gray-700">
            You need a payment method to book.{" "}
            <Link to="/profile?tab=payments" className="text-red-700 underline">
              Add one in your profile
            </Link>
          </p>
        ) : (
          <div className="space-y-2">
            {methods.map((m) => {
              const expired = isExpired(m.expiry);
              return (
                <label
                  key={m.id}
                  className={`flex items-center gap-3 rounded border p-3 ${
                    expired ? "opacity-50" : "cursor-pointer"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={methodId === m.id}
                    disabled={expired}
                    onChange={() => setMethodId(m.id)}
                  />
                  <span>
                    {m.provider} • {m.nickname} •••• {m.last4}
                    {expired && " (expired)"}
                  </span>
                </label>
              );
            })}
            <p className="text-xs text-gray-500">
              This is a demo, so no real payment is made.{" "}
              <Link to="/profile?tab=payments" className="text-red-700 underline">
                Manage payment methods
              </Link>
            </p>
          </div>
        )}

        {error && <p className="mt-3 text-red-600">{error}</p>}

        <button
          onClick={handleConfirm}
          disabled={!allowed || selected.length === 0 || !methodId || saving}
          className="mt-4 rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
        >
          {saving ? "Processing..." : `Pay ${formatPeso(total)} and confirm`}
        </button>
      </div>

      {receipt && (
        <div
          className="mt-6 rounded-lg bg-white p-6 shadow"
          style={{ boxShadow: "0 0 0 1px rgba(74, 222, 128, 0.5)" }}
        >
          <h2 className="text-lg font-bold text-green-700">Booking confirmed</h2>
          <p className="mt-2 font-mono text-2xl tracking-wider text-amber-700">
            {receipt.reference_code}
          </p>
          <p className="mt-1 text-gray-700">
            Seats {receipt.seats}. Paid {formatPeso(receipt.total)} with {receipt.paidWith}.
          </p>
          {Number(receipt.discount) > 0 && (
            <p className="text-sm text-green-700">
              {receipt.promo_label}. You saved {formatPeso(receipt.discount)} from{" "}
              {formatPeso(receipt.subtotal)}.
            </p>
          )}
          <p className="mt-2 text-sm text-gray-500">
            Show this reference code at the cinema, along with a valid ID.
          </p>
          <Link to="/profile?tab=bookings" className="mt-3 inline-block text-red-700 underline">
            View my bookings
          </Link>
        </div>
      )}
    </main>
  );
}