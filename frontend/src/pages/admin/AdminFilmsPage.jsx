import { useEffect, useState } from "react";
import api from "../../services/api";
import { GENRES, RATINGS } from "../../utils/filmOptions";

const emptyForm = {
  title: "",
  genre: "",
  duration_minutes: "",
  rating: "",
  status: "Now Showing",
  poster_url: "",
  synopsis: ""
};

export default function AdminFilmsPage() {
  const [films, setFilms] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [genreFilter, setGenreFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadFilms() {
    try {
      const response = await api.get("/films");
      setFilms(response.data);
    } catch (err) {
      console.error("Failed to load films:", err);
      setError("Unable to load films.");
    }
  }

  useEffect(() => {
    loadFilms();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function handleEdit(film) {
    setEditingId(film.id);
    setForm({
      title: film.title,
      genre: film.genre || "",
      duration_minutes: String(film.duration_minutes),
      rating: film.rating || "",
      status: film.status,
      poster_url: film.poster_url || "",
      synopsis: film.synopsis || ""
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
    try {
      setSaving(true);
      setMessage("");
      setError("");

      const filmData = { ...form, duration_minutes: Number(form.duration_minutes) };

      if (editingId !== null) {
        await api.put(`/films/${editingId}`, filmData);
        setMessage("Film updated successfully.");
      } else {
        await api.post("/films", filmData);
        setMessage("Film saved successfully.");
      }

      setEditingId(null);
      setForm(emptyForm);
      await loadFilms();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save the film.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(film) {
    const confirmed = window.confirm(`Delete "${film.title}"?`);
    if (!confirmed) return;

    try {
      setMessage("");
      setError("");
      await api.delete(`/films/${film.id}`);
      if (editingId === film.id) handleCancelEdit();
      setMessage("Film deleted successfully.");
      await loadFilms();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete the film.");
    }
  }

  const genres = [...new Set(films.map((film) => film.genre))];

  const filteredFilms = films.filter(
    (film) =>
      film.title.toLowerCase().includes(search.toLowerCase()) &&
      (genreFilter === "" || film.genre === genreFilter) &&
      (statusFilter === "" || film.status === statusFilter)
  );

  // A film's duration is locked once it has showtimes
  const editingFilm = films.find((film) => film.id === editingId);
  const durationLocked = Boolean(editingFilm && Number(editingFilm.showtime_count) > 0);

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Films</h1>

      <form
        onSubmit={handleSave}
        className="mb-8 grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-2"
      >
        <h2 className="text-xl font-semibold md:col-span-2">
          {editingId !== null ? "Edit Film" : "Add New Film"}
        </h2>

        <input
          name="title"
          value={form.title}
          onChange={handleChange}
          placeholder="Title"
          required
          className="rounded border p-3"
        />
        <select
          name="genre"
          value={form.genre}
          onChange={handleChange}
          required
          className="rounded border p-3"
        >
          <option value="">Select a genre</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <input
          name="duration_minutes"
          type="number"
          min="1"
          value={form.duration_minutes}
          onChange={handleChange}
          placeholder="Duration in minutes"
          required
          disabled={durationLocked}
          className="rounded border p-3 disabled:bg-gray-100"
        />
        <select
          name="rating"
          value={form.rating}
          onChange={handleChange}
          required
          className="rounded border p-3"
        >
          <option value="">Select a rating</option>
          {RATINGS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select
          name="status"
          value={form.status}
          onChange={handleChange}
          className="rounded border p-3"
        >
          <option value="Now Showing">Now Showing</option>
          <option value="Coming Soon">Coming Soon</option>
          <option value="Archived">Archived</option>
        </select>
        <input
          name="poster_url"
          value={form.poster_url}
          onChange={handleChange}
          placeholder="Poster, like /posters/parasite.jpg"
          className="rounded border p-3"
        />
        <textarea
          name="synopsis"
          value={form.synopsis}
          onChange={handleChange}
          placeholder="Synopsis"
          rows="3"
          className="rounded border p-3 md:col-span-2"
        />

        {durationLocked && (
          <p className="text-sm text-amber-700 md:col-span-2">
            This film already has showtimes, so its duration can't be changed.
          </p>
        )}

        <div className="flex gap-3 md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId !== null ? "Update Film" : "Save Film"}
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
        <div className="mb-4 grid gap-3 md:grid-cols-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search films..."
            className="rounded border p-3"
          />
          <select
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Genres</option>
            {genres.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Statuses</option>
            <option value="Now Showing">Now Showing</option>
            <option value="Coming Soon">Coming Soon</option>
            <option value="Archived">Archived</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950 text-amber-400">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Poster</th>
                <th className="p-3">Title</th>
                <th className="p-3">Genre</th>
                <th className="p-3">Duration</th>
                <th className="p-3">Rating</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredFilms.length === 0 && (
                <tr>
                  <td colSpan="8" className="p-4 text-center text-gray-500">
                    No films found.
                  </td>
                </tr>
              )}
              {filteredFilms.map((film) => (
                <tr key={film.id} className="border-t">
                  <td className="p-3">{film.id}</td>
                  <td className="p-3">
                    <img
                      src={film.poster_url}
                      alt={film.title}
                      className="h-16 w-11 rounded object-cover"
                    />
                  </td>
                  <td className="p-3 font-medium">{film.title}</td>
                  <td className="p-3">{film.genre}</td>
                  <td className="p-3">{film.duration_minutes} min</td>
                  <td className="p-3">{film.rating}</td>
                  <td className="p-3">
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium ${
                        film.status === "Now Showing"
                          ? "bg-green-100 text-green-800"
                          : film.status === "Coming Soon"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {film.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(film)}
                        className="rounded bg-amber-500 px-3 py-1 text-white hover:bg-amber-600"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(film)}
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