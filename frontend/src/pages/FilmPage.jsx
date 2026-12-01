import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { canWatch, RATING_MIN_AGE } from "../utils/rules";
import { formatDate, formatTime, formatPeso, todayString } from "../utils/format";

export default function FilmPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [film, setFilm] = useState(null);
  const [showtimes, setShowtimes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const filmResponse = await api.get(`/films/${id}`);
        setFilm(filmResponse.data);

        const showtimeResponse = await api.get("/showtimes", {
          params: { film_id: id }
        });
        setShowtimes(showtimeResponse.data);
      } catch (err) {
        console.error("Failed to load film:", err);
        setError("Unable to load this film.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  if (loading) return <p className="p-8">Loading...</p>;
  if (error) return <p className="p-8 text-red-600">{error}</p>;

  // Only shows that haven't started yet, grouped by date
  const today = todayString();
  const nowTime = new Date().toTimeString().slice(0, 8);
  const upcoming = showtimes.filter(
    (s) => s.show_date > today || (s.show_date === today && s.show_time > nowTime)
  );
  const dates = [...new Set(upcoming.map((s) => s.show_date))];

  // Customers book. Guests are sent to login. Admin and cashier can only look.
  const canBook = !user || user.role === "customer";
  const minAge = RATING_MIN_AGE[film.rating] ?? 0;

  return (
    <main className="mx-auto max-w-5xl p-6">
      <div className="grid gap-8 rounded-lg bg-white p-6 shadow md:grid-cols-[260px_1fr]">
        <img
          src={film.poster_url}
          alt={film.title}
          className="h-96 w-full rounded object-cover"
        />

        <div>
          <h1 className="text-3xl font-bold">{film.title}</h1>
          <p className="mt-2 text-gray-500">
            {film.genre} • {film.duration_minutes} min • {film.rating}
          </p>
          <span
            className={`mt-3 inline-block rounded px-2 py-1 text-xs font-medium ${
              film.status === "Now Showing"
                ? "bg-green-100 text-green-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {film.status}
          </span>
          <p className="mt-4 leading-7 text-gray-700">{film.synopsis}</p>
        </div>
      </div>

      <section className="mt-6 rounded-lg bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-bold">Showtimes</h2>

        {user?.role === "customer" && minAge > 0 && (
          <p className="mb-4 text-sm text-amber-700">
            This film is rated {film.rating}. You must be {minAge} or older on the show
            date to book it. Valid ID is checked at the cinema entrance.
          </p>
        )}

        {dates.length === 0 && <p className="text-gray-500">No showtimes yet.</p>}

        {!canBook && (
          <p className="mb-4 text-sm text-gray-500">
            Booking is for customer accounts.
          </p>
        )}

        {dates.map((date) => (
          <div key={date} className="mb-5">
            <h3 className="mb-2 font-semibold text-red-700">{formatDate(date)}</h3>

            <div className="flex flex-wrap gap-3">
              {upcoming
                .filter((s) => s.show_date === date)
                .map((s) => {
                  const seatsLeft = s.capacity - s.seats_taken;
                  const boxClass = "min-w-[110px] rounded border p-3 text-center text-sm";

                  if (seatsLeft === 0) {
                    return (
                      <div key={s.id} className={`${boxClass} bg-gray-100 text-gray-400`}>
                        <p className="font-semibold">{formatTime(s.show_time)}</p>
                        <p>{s.hall_name}</p>
                        <p>Sold out</p>
                      </div>
                    );
                  }

                  if (user?.role === "customer" && !canWatch(film.rating, user.birth_date, s.show_date)) {
                    return (
                      <div key={s.id} className={`${boxClass} bg-gray-100 text-gray-400`}>
                        <p className="font-semibold">{formatTime(s.show_time)}</p>
                        <p>{s.hall_name}</p>
                        <p className="text-xs">Ages {minAge}+ only</p>
                      </div>
                    );
                  }

                  const content = (
                    <>
                      {s.promo_label && (
                        <p className="mb-1 rounded bg-amber-100 px-1 text-xs font-medium text-amber-800">
                          {s.promo_label}
                        </p>
                      )}
                      <p className="font-semibold">{formatTime(s.show_time)}</p>
                      <p>{s.hall_name}</p>
                      <p>
                        {s.regular_price && (
                          <span className="mr-1 text-xs text-gray-400 line-through">
                            {formatPeso(s.regular_price)}
                          </span>
                        )}
                        {formatPeso(s.price)}
                      </p>
                      <p className="text-xs text-gray-500">{seatsLeft} seats left</p>
                    </>
                  );

                  return canBook ? (
                    <Link
                      key={s.id}
                      to={user ? `/book/${s.id}` : "/login"}
                      className={`${boxClass} hover:border-red-700 hover:bg-red-50`}
                    >
                      {content}
                    </Link>
                  ) : (
                    <div key={s.id} className={boxClass}>
                      {content}
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}