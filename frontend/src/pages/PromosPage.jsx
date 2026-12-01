import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { formatDate, formatTime, formatPeso } from "../utils/format";

export default function PromosPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPromos() {
      try {
        const response = await api.get("/promos/public");
        setData(response.data);
      } catch (err) {
        console.error("Failed to load promos:", err);
        setError("Unable to load the promos.");
      }
    }
    loadPromos();
  }, []);

  if (error) return <p className="p-8 text-red-600">{error}</p>;
  if (!data) return <p className="p-8">Loading...</p>;

  const { codes, discounts, showtimes } = data;

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="mb-2 text-3xl font-bold">Promos</h1>
      <p className="mb-8 text-gray-600">
        Save on your next movie. Only one discount can be used on each booking.
      </p>

      <section className="mb-10">
        <h2 className="mb-1 text-2xl font-bold">Promo codes</h2>
        <p className="mb-4 text-sm text-gray-500">
          Type the code in the promo box when you book online.
        </p>
        {codes.length === 0 ? (
          <p className="text-gray-500">No promo codes right now. Check back soon.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {codes.map((c) => (
              <div key={c.id} className="rounded-lg border-t-4 border-amber-400 bg-white p-5 shadow">
                <p className="text-sm text-gray-500">{c.name}</p>
                <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-amber-700">
                  {c.code}
                </p>
                <p className="mt-1 text-lg font-semibold">{Number(c.percent)}% off tickets</p>
                {c.description && <p className="mt-2 text-sm text-gray-600">{c.description}</p>}
                <p className="mt-2 text-xs text-gray-500">
                  {c.valid_until ? `Valid until ${formatDate(c.valid_until)}` : "No end date"}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mb-10">
        <h2 className="mb-1 text-2xl font-bold">Discounts at the counter</h2>
        <p className="mb-4 text-sm text-gray-500">
          Show a valid ID to the cashier when you buy your ticket at the cinema.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          {discounts.map((d) => (
            <div key={d.id} className="rounded-lg bg-white p-5 shadow">
              <p className="text-3xl font-bold text-red-700">{Number(d.percent)}%</p>
              <p className="mt-1 font-semibold">{d.name}</p>
              {d.description && <p className="mt-2 text-sm text-gray-600">{d.description}</p>}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-2xl font-bold">Promo showtimes</h2>
        <p className="mb-4 text-sm text-gray-500">
          Special prices on selected screenings.
        </p>
        {showtimes.length === 0 ? (
          <p className="text-gray-500">No promo showtimes right now.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {showtimes.map((s) => (
              <Link
                key={s.id}
                to={`/films/${s.film_id}`}
                className="flex gap-4 rounded-lg bg-white p-4 shadow transition hover:-translate-y-1"
              >
                <img
                  src={s.poster_url}
                  alt={s.title}
                  className="h-24 w-16 rounded object-cover"
                />
                <div>
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                    {s.promo_label}
                  </span>
                  <p className="mt-1 font-semibold">{s.title}</p>
                  <p className="text-sm text-gray-600">
                    {formatDate(s.show_date)} • {formatTime(s.show_time)} • {s.hall_name}
                  </p>
                  <p className="mt-1">
                    {s.regular_price && (
                      <span className="mr-2 text-sm text-gray-400 line-through">
                        {formatPeso(s.regular_price)}
                      </span>
                    )}
                    <span className="font-bold text-red-700">{formatPeso(s.price)}</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}