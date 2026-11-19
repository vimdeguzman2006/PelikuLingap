import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function HomePage() {
  const [films, setFilms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [status, setStatus] = useState("Now Showing");

  useEffect(() => {
    async function loadFilms() {
      try {
        const response = await api.get("/films");
        setFilms(response.data);
      } catch (err) {
        console.error("Failed to load films:", err);
        setError("Unable to load films. Please check the server.");
      } finally {
        setLoading(false);
      }
    }
    loadFilms();
  }, []);

  // Genre dropdown options, taken from the films themselves
  const genres = [...new Set(films.map((film) => film.genre))];

  const filteredFilms = films.filter(
    (film) =>
      film.status !== "Archived" &&
      film.title.toLowerCase().includes(search.toLowerCase()) &&
      (genre === "" || film.genre === genre) &&
      (status === "" || film.status === status)
  );

  return (
    <div>
      <section className="bg-neutral-950 px-6 py-14 text-center text-white">
        <h1 className="text-4xl font-bold text-amber-400">PelikuLingap</h1>
        <p className="mt-3 text-gray-300">
          Your seat is waiting. Browse films, book seats, and enjoy the show.
        </p>
      </section>

      <main className="mx-auto max-w-7xl p-6">
        <div className="mb-6 grid gap-3 rounded-lg bg-white p-4 shadow md:grid-cols-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search films..."
            className="rounded border p-3"
          />
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Genres</option>
            {genres.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Films</option>
            <option value="Now Showing">Now Showing</option>
            <option value="Coming Soon">Coming Soon</option>
          </select>
        </div>

        {loading && <p>Loading films...</p>}
        {error && <p className="text-red-600">{error}</p>}

        {!loading && !error && filteredFilms.length === 0 && (
          <p>No films found.</p>
        )}

        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-5">
          {filteredFilms.map((film) => (
            <Link
              key={film.id}
              to={`/films/${film.id}`}
              className="overflow-hidden rounded-lg bg-white shadow transition hover:-translate-y-1 hover:shadow-lg"
            >
              <img
                src={film.poster_url}
                alt={film.title}
                className="h-72 w-full object-cover"
              />
              <div className="p-3">
                <h3 className="font-semibold">{film.title}</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {film.genre} • {film.duration_minutes} min • {film.rating}
                </p>
                <span
                  className={`mt-2 inline-block rounded px-2 py-1 text-xs font-medium ${
                    film.status === "Now Showing"
                      ? "bg-green-100 text-green-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {film.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}