import { useEffect, useState } from "react";
import api from "../../services/api";
import { formatDate, formatTime, formatPeso, todayString } from "../../utils/format";

const emptyForm = {
  film_id: "",
  hall_id: "",
  show_date: todayString(),
  show_time: "",
  price: "",
  promo_label: "",
  regular_price: ""
};

// Adds minutes to "HH:MM:SS" and says if the result passes midnight
function addMinutes(time, minutes) {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + Number(minutes);
  const wrapped = total % (24 * 60);
  const hh = String(Math.floor(wrapped / 60)).padStart(2, "0");
  const mm = String(wrapped % 60).padStart(2, "0");
  return { time: `${hh}:${mm}:00`, nextDay: total >= 24 * 60 };
}

export default function AdminShowtimesPage() {
  const [showtimes, setShowtimes] = useState([]);
  const [films, setFilms] = useState([]);
  const [halls, setHalls] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [timeFilter, setTimeFilter] = useState("upcoming");
  const [dateFilter, setDateFilter] = useState("");
  const [filmFilter, setFilmFilter] = useState("");
  const [hallFilter, setHallFilter] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadShowtimes() {
    try {
      const response = await api.get("/showtimes");
      setShowtimes(response.data);
    } catch (err) {
      console.error("Failed to load showtimes:", err);
      setError("Unable to load showtimes.");
    }
  }

  useEffect(() => {
    async function loadAll() {
      try {
        const filmResponse = await api.get("/films");
        setFilms(filmResponse.data);
        const hallResponse = await api.get("/halls");
        setHalls(hallResponse.data);
      } catch (err) {
        console.error("Failed to load films and halls:", err);
        setError("Unable to load films and cinema halls.");
      }
      await loadShowtimes();
    }
    loadAll();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function handleEdit(showtime) {
    setEditingId(showtime.id);
    setForm({
      film_id: String(showtime.film_id),
      hall_id: String(showtime.hall_id),
      show_date: showtime.show_date,
      show_time: showtime.show_time.slice(0, 5),
      price: String(showtime.price),
      promo_label: showtime.promo_label || "",
      regular_price: showtime.regular_price ? String(Number(showtime.regular_price)) : ""
    });
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
  }

  async function handleSave(event) {
    event.preventDefault();

    // The promo fields go together
    const hasLabel = form.promo_label.trim() !== "";
    const hasRegular = form.regular_price !== "";
    if (hasLabel !== hasRegular) {
      setError("A promo showtime needs both a promo label and a regular price.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");
      setError("");

      const showtimeData = {
        film_id: Number(form.film_id),
        hall_id: Number(form.hall_id),
        show_date: form.show_date,
        show_time: form.show_time,
        price: Number(form.price),
        promo_label: form.promo_label.trim(),
        regular_price: hasRegular ? Number(form.regular_price) : ""
      };

      if (editingId !== null) {
        await api.put(`/showtimes/${editingId}`, showtimeData);
        setMessage("Showtime updated successfully.");
      } else {
        await api.post("/showtimes", showtimeData);
        setMessage("Showtime saved successfully.");
      }

      setEditingId(null);
      setForm(emptyForm);
      await loadShowtimes();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save the showtime.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(showtime) {
    const confirmed = window.confirm(
      `Delete the ${formatTime(showtime.show_time)} showtime of ${showtime.title}? Any cancelled bookings tied to it will be removed too.`
    );
    if (!confirmed) return;

    try {
      setMessage("");
      setError("");
      await api.delete(`/showtimes/${showtime.id}`);
      if (editingId === showtime.id) handleCancelEdit();
      setMessage("Showtime deleted successfully.");
      await loadShowtimes();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete the showtime.");
    }
  }

  const isEnded = (s) => Number(s.has_ended) === 1;

  // The form only offers Now Showing films (plus the film being edited)
  const formFilms = films.filter(
    (film) => film.status === "Now Showing" || String(film.id) === form.film_id
  );

  // Preview of what is already scheduled in the chosen hall on the chosen date
  const selectedHall = halls.find((hall) => String(hall.id) === form.hall_id);
  const hallSchedule = showtimes.filter(
    (s) =>
      String(s.hall_id) === form.hall_id &&
      s.show_date === form.show_date &&
      s.id !== editingId
  );

  const filteredShowtimes = showtimes.filter(
    (s) =>
      (timeFilter === "all" ||
        (timeFilter === "upcoming" ? !isEnded(s) : isEnded(s))) &&
      (dateFilter === "" || s.show_date === dateFilter) &&
      (filmFilter === "" || String(s.film_id) === filmFilter) &&
      (hallFilter === "" || String(s.hall_id) === hallFilter)
  );

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Showtimes</h1>

      <form
        onSubmit={handleSave}
        className="mb-8 grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-2"
      >
        <h2 className="text-xl font-semibold md:col-span-2">
          {editingId !== null ? "Edit Showtime" : "Add New Showtime"}
        </h2>

        <select
          name="film_id"
          value={form.film_id}
          onChange={handleChange}
          required
          className="rounded border p-3"
        >
          <option value="">Select a film</option>
          {formFilms.map((film) => (
            <option key={film.id} value={film.id}>
              {film.title} ({film.duration_minutes} min)
            </option>
          ))}
        </select>

        <select
          name="hall_id"
          value={form.hall_id}
          onChange={handleChange}
          required
          className="rounded border p-3"
        >
          <option value="">Select a cinema hall</option>
          {halls.map((hall) => (
            <option key={hall.id} value={hall.id}>
              {hall.name} ({hall.seat_count} seats)
            </option>
          ))}
        </select>

        <input
          name="show_date"
          type="date"
          min={todayString()}
          value={form.show_date}
          onChange={handleChange}
          required
          className="rounded border p-3"
        />
        <input
          name="show_time"
          type="time"
          value={form.show_time}
          onChange={handleChange}
          required
          className="rounded border p-3"
        />
        <input
          name="price"
          type="number"
          min="0"
          step="0.01"
          value={form.price}
          onChange={handleChange}
          placeholder="Ticket price"
          required
          className="rounded border p-3"
        />
        <div />

        <div className="rounded border border-dashed p-4 md:col-span-2">
          <p className="mb-3 text-sm font-semibold">Promo showtime (optional)</p>
          <p className="mb-3 text-xs text-gray-500">
            Use this for early bird or matinee deals. Customers see the label and the
            regular price crossed out, and the ticket price above is what they pay.
            Promo codes and counter discounts can't be added on top.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <input
              name="promo_label"
              value={form.promo_label}
              onChange={handleChange}
              placeholder="Label, like Early Bird"
              maxLength={40}
              className="rounded border p-3"
            />
            <input
              name="regular_price"
              type="number"
              min="0"
              step="0.01"
              value={form.regular_price}
              onChange={handleChange}
              placeholder="Regular price (higher than the ticket price)"
              className="rounded border p-3"
            />
          </div>
        </div>

        <p className="text-sm text-gray-500 md:col-span-2">
          Screenings start no earlier than 9:00 AM and must end by 1:00 AM. Leave
          at least 60 minutes between screenings in the same cinema hall.
        </p>

        {selectedHall && form.show_date && (
          <div className="rounded border bg-gray-50 p-4 md:col-span-2">
            <p className="mb-2 text-sm font-semibold">
              {selectedHall.name} on {formatDate(form.show_date)}
            </p>
            {hallSchedule.length === 0 ? (
              <p className="text-sm text-gray-500">No screenings yet on this date.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {hallSchedule.map((s) => {
                  const end = addMinutes(s.show_time, s.duration_minutes);
                  return (
                    <li key={s.id}>
                      {formatTime(s.show_time)} to {formatTime(end.time)}
                      {end.nextDay ? " (next day)" : ""}, {s.title}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId !== null ? "Update Showtime" : "Save Showtime"}
          </button>
          {editingId !== null && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="rounded bg-gray-500 px-5 py-3 text-white"
            >
              Cancel
            </button>
          )}
        </div>

        {message && <p className="text-green-700 md:col-span-2">{message}</p>}
        {error && <p className="text-red-600 md:col-span-2">{error}</p>}
      </form>

      <div className="rounded-lg bg-white p-5 shadow">
        <div className="mb-4 grid gap-3 md:grid-cols-5">
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="rounded border p-3"
          >
            <option value="upcoming">Upcoming</option>
            <option value="past">Past (ended)</option>
            <option value="all">All</option>
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded border p-3"
          />
          <select
            value={filmFilter}
            onChange={(e) => setFilmFilter(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Films</option>
            {films.map((film) => (
              <option key={film.id} value={film.id}>{film.title}</option>
            ))}
          </select>
          <select
            value={hallFilter}
            onChange={(e) => setHallFilter(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Cinema Halls</option>
            {halls.map((hall) => (
              <option key={hall.id} value={hall.id}>{hall.name}</option>
            ))}
          </select>
          <button
            onClick={() => {
              setTimeFilter("upcoming");
              setDateFilter("");
              setFilmFilter("");
              setHallFilter("");
            }}
            className="rounded bg-gray-200 p-3 hover:bg-gray-300"
          >
            Clear Filters
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950 text-amber-400">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Film</th>
                <th className="p-3">Cinema Hall</th>
                <th className="p-3">Date</th>
                <th className="p-3">Time</th>
                <th className="p-3">Price</th>
                <th className="p-3">Seats Taken</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredShowtimes.length === 0 && (
                <tr>
                  <td colSpan="8" className="p-4 text-center text-gray-500">
                    No showtimes found.
                  </td>
                </tr>
              )}
              {filteredShowtimes.map((s) => (
                <tr key={s.id} className="border-t">
                  <td className="p-3">{s.id}</td>
                  <td className="p-3 font-medium">{s.title}</td>
                  <td className="p-3">{s.hall_name}</td>
                  <td className="p-3">{formatDate(s.show_date)}</td>
                  <td className="p-3">{formatTime(s.show_time)}</td>
                  <td className="p-3">
                    {s.regular_price && (
                      <span className="mr-1 text-xs text-gray-400 line-through">
                        {formatPeso(s.regular_price)}
                      </span>
                    )}
                    {formatPeso(s.price)}
                    {s.promo_label && (
                      <span className="mt-1 block w-fit rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                        {s.promo_label}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    {s.seats_taken} / {s.capacity}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      {Number(s.active_count) > 0 ? (
                        <span
                          title="Has active bookings or ticket sales"
                          className="rounded bg-gray-200 px-3 py-1 text-gray-600"
                        >
                          Locked
                        </span>
                      ) : isEnded(s) ? (
                        <span className="rounded bg-gray-100 px-3 py-1 text-gray-500">
                          Ended
                        </span>
                      ) : (
                        <button
                          onClick={() => handleEdit(s)}
                          className="rounded bg-amber-500 px-3 py-1 text-white hover:bg-amber-600"
                        >
                          Edit
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(s)}
                        className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </div>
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