import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import SeatPicker from "../components/SeatPicker";
import { formatDate, formatTime, formatPeso } from "../utils/format";

const MAX_SEATS = 4;

export default function BookingPage() {
  const { showtimeId } = useParams();

  const [showtime, setShowtime] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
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

  function toggleSeat(seatId) {
    setError("");
    setMessage("");

    if (selected.includes(seatId)) {
      setSelected(selected.filter((id) => id !== seatId));
    } else if (selected.length >= MAX_SEATS) {
      setError(`You can book up to ${MAX_SEATS} seats at a time.`);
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
        showtime_id: Number(showtimeId),
        seat_ids: selected
      });

      setMessage(
        `Booked! Reservation #${response.data.id}, total ${formatPeso(response.data.total_amount)}.`
      );
      setSelected([]);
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

  const selectedLabels = seats
    .filter((seat) => selected.includes(seat.id))
    .map((seat) => `${seat.row_label}${seat.seat_number}`)
    .join(", ");

  const total = Number(showtime.price) * selected.length;

  return (
    <main className="mx-auto max-w-4xl p-6">
      <Link to={`/films/${showtime.film_id}`} className="text-sm text-red-700 underline">
        Back to film
      </Link>

      <div className="mt-3 rounded-lg bg-white p-6 shadow">
        <h1 className="text-2xl font-bold">{showtime.title}</h1>
        <p className="mt-1 text-gray-600">
          {formatDate(showtime.show_date)} • {formatTime(showtime.show_time)} •{" "}
          {showtime.hall_name} • {formatPeso(showtime.price)} per seat
        </p>
      </div>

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
        <p className="mt-2 text-xl font-bold">Total: {formatPeso(total)}</p>

        {error && <p className="mt-3 text-red-600">{error}</p>}
        {message && (
          <p className="mt-3 text-green-700">
            {message}{" "}
            <Link to="/my-bookings" className="underline">View my bookings</Link>
          </p>
        )}

        <button
          onClick={handleConfirm}
          disabled={selected.length === 0 || saving}
          className="mt-4 rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
        >
          {saving ? "Booking..." : "Confirm Booking"}
        </button>
      </div>
    </main>
  );
}