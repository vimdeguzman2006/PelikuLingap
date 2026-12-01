import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

const STATUS_OPTIONS = [
  { value: "Now Showing", label: "Now Showing" },
  { value: "Coming Soon", label: "Coming Soon" },
  { value: "", label: "All" }
];

const SORTS = {
  newest: "Newest first",
  title: "Title A to Z",
  shortest: "Shortest first"
};

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export default function HomePage() {
  const [films, setFilms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [status, setStatus] = useState("Now Showing");
  const [sort, setSort] = useState("newest");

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

  const visible = films.filter((film) => film.status !== "Archived");

  // Genre chips, taken from the films themselves
  const genres = [...new Set(visible.map((film) => film.genre))].sort();

  // The big banner shows the first film that is now showing
  const featured = visible.find((film) => film.status === "Now Showing" && film.poster_url);

  const filtered = visible
    .filter(
      (film) =>
        film.title.toLowerCase().includes(search.trim().toLowerCase()) &&
        (genre === "" || film.genre === genre) &&
        (status === "" || film.status === status)
    )
    .sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "shortest") return a.duration_minutes - b.duration_minutes;
      return b.id - a.id;
    });

  const filtersActive = search !== "" || genre !== "" || status !== "Now Showing" || sort !== "newest";

  function clearFilters() {
    setSearch("");
    setGenre("");
    setStatus("Now Showing");
    setSort("newest");
  }

  return (
    <div>
      {/* Banner */}
      <section className="relative overflow-hidden">
        {featured && (
          <div
            className="absolute inset-0 scale-110 bg-cover bg-center opacity-25 blur-md"
            style={{ backgroundImage: `url(${featured.poster_url})` }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-[#09090b]" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-6 py-12 md:grid-cols-[1fr_220px] md:py-16">
          {featured ? (
            <>
              <div>
                <p className="text-xs tracking-[0.35em] text-amber-300">NOW SHOWING</p>
                <h1 className="mt-3 text-4xl font-bold md:text-5xl">{featured.title}</h1>
                <p className="mt-3 text-gray-300">
                  {featured.genre} • {featured.duration_minutes} min • {featured.rating}
                </p>
                {featured.synopsis && (
                  <p className="mt-4 line-clamp-3 max-w-xl text-gray-300">{featured.synopsis}</p>
                )}
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to={`/films/${featured.id}`}
                    className="rounded bg-red-700 px-6 py-3 font-semibold text-white hover:bg-red-800"
                  >
                    Book tickets
                  </Link>
                  <Link
                    to="/promos"
                    className="rounded border border-amber-400 px-6 py-3 font-semibold text-amber-300 hover:bg-amber-400 hover:text-black"
                  >
                    See promos
                  </Link>
                </div>
              </div>
              <Link to={`/films/${featured.id}`} className="hidden md:block">
                <img
                  src={featured.poster_url}
                  alt={featured.title}
                  className="aspect-[2/3] w-full rounded-lg object-cover shadow-2xl ring-1 ring-amber-400/40"
                />
              </Link>
            </>
          ) : (
            <div className="md:col-span-2">
              <h1 className="text-4xl font-bold md:text-5xl">PelikuLingap</h1>
              <p className="mt-3 text-gray-300">
                Your seat is waiting. Browse films, book seats, and enjoy the show.
              </p>
            </div>
          )}
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        {/* Search and filters */}
        <div className="-mt-4 rounded-xl bg-white p-4 shadow sm:p-5">
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
              <SearchIcon />
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for a film..."
              className="w-full rounded-full border py-3 pl-12 pr-12"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xl leading-none text-gray-400 hover:text-white"
              >
                ×
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div role="group" className="inline-flex rounded-full border p-1">
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => setStatus(option.value)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                    status === option.value
                      ? "bg-red-700 text-white"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort films"
              className="rounded-full border px-4 py-2 text-sm"
            >
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {genres.length > 0 && (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {["", ...genres].map((g) => (
                <button
                  key={g || "all"}
                  type="button"
                  onClick={() => setGenre(g)}
                  className={`shrink-0 rounded-full border px-4 py-1.5 text-sm transition ${
                    genre === g
                      ? "border-amber-400 bg-amber-400 font-semibold text-black"
                      : "text-gray-300 hover:border-amber-400"
                  }`}
                >
                  {g || "All genres"}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Results */}
        <div className="mb-4 mt-6 flex items-center justify-between">
          <p className="text-sm text-gray-400">
            {loading ? "Loading films..." : `${filtered.length} ${filtered.length === 1 ? "film" : "films"}`}
          </p>
          {filtersActive && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm text-red-700 underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {error && <p className="text-red-600">{error}</p>}

        {loading && (
          <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, index) => (
              <div key={index} className="aspect-[2/3] animate-pulse rounded-xl bg-white/5" />
            ))}
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <p className="text-lg font-semibold">No films match your search</p>
            <p className="mt-1 text-sm text-gray-400">Try another title, or clear the filters.</p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded bg-red-700 px-5 py-2 text-white hover:bg-red-800"
            >
              Clear filters
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-5">
          {filtered.map((film) => (
            <Link
              key={film.id}
              to={`/films/${film.id}`}
              className="group overflow-hidden rounded-xl bg-white shadow"
            >
              <div className="relative overflow-hidden">
                <img
                  src={film.poster_url}
                  alt={film.title}
                  className="aspect-[2/3] w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-1 text-xs font-bold text-amber-300">
                  {film.rating}
                </span>
                {film.status === "Coming Soon" && (
                  <span className="absolute bottom-2 left-2 rounded bg-amber-400 px-2 py-1 text-xs font-bold text-black">
                    Coming soon
                  </span>
                )}
              </div>
              <div className="p-3">
                <h3 className="line-clamp-2 font-semibold">{film.title}</h3>
                <p className="mt-1 text-sm text-gray-400">
                  {film.genre} • {film.duration_minutes} min
                </p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}