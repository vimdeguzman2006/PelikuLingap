import { useEffect, useState } from "react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import api from "../../services/api";
import { formatDate, formatTime, formatPeso } from "../../utils/format";

const PIE_COLORS = ["#b91c1c", "#f59e0b"];

const levelBadge = {
  Out: "bg-red-600 text-white",
  Low: "bg-red-100 text-red-800",
  Moderate: "bg-yellow-100 text-yellow-800"
};

// "2026-11-18" -> "Nov 18"
function shortDay(day) {
  return new Date(`${day}T00:00:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric"
  });
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const response = await api.get("/reports/dashboard");
        setData(response.data);
      } catch (err) {
        console.error("Failed to load dashboard:", err);
        setError("Unable to load the dashboard.");
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  const { cards, occupancy_today, today_showtimes, top_films, sales_by_day, recent_bookings, stock_alerts } = data;

  const totalRevenue = cards.ticket_revenue + cards.concession_revenue;
  const revenueSplit = [
    { name: "Tickets", value: cards.ticket_revenue },
    { name: "Snack bar", value: cards.concession_revenue }
  ];

  const salesChartData = sales_by_day.map((d) => ({ ...d, label: shortDay(d.day) }));
  const filmChartData = top_films.map((f) => ({ ...f, tickets_sold: Number(f.tickets_sold) }));

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Dashboard</h1>

      {/* Cards */}
      <div className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Total revenue</p>
          <p className="text-3xl font-bold">{formatPeso(totalRevenue)}</p>
          <p className="mt-1 text-xs text-gray-500">
            Tickets {formatPeso(cards.ticket_revenue)} • Snacks {formatPeso(cards.concession_revenue)}
          </p>
        </div>
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Tickets sold</p>
          <p className="text-3xl font-bold">{cards.tickets_sold}</p>
          <p className="mt-1 text-xs text-gray-500">{cards.reservations} reservations</p>
        </div>
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Today's occupancy</p>
          <p className="text-3xl font-bold">{occupancy_today.percent}%</p>
          <p className="mt-1 text-xs text-gray-500">
            {occupancy_today.seats_taken} of {occupancy_today.capacity} seats
          </p>
        </div>
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Low stock items</p>
          <p className={`text-3xl font-bold ${cards.low_stock_items > 0 ? "text-red-700" : ""}`}>
            {cards.low_stock_items}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {cards.moderate_stock_items} moderate
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-4 text-lg font-bold">Sales, last 7 days</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salesChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip formatter={(value) => formatPeso(value)} />
                <Legend />
                <Line type="monotone" dataKey="tickets" name="Tickets" stroke="#b91c1c" strokeWidth={2} />
                <Line type="monotone" dataKey="concessions" name="Snack bar" stroke="#f59e0b" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-4 text-lg font-bold">Revenue split</h2>
          {totalRevenue === 0 ? (
            <p className="text-gray-500">No sales yet.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={revenueSplit} dataKey="value" nameKey="name" outerRadius={95} label>
                    {revenueSplit.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatPeso(value)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-4 text-lg font-bold">Top films by tickets sold</h2>
          {filmChartData.length === 0 ? (
            <p className="text-gray-500">No showtimes yet.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filmChartData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="title" width={150} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="tickets_sold" name="Tickets sold" fill="#b91c1c" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-4 text-lg font-bold">Today's showtimes</h2>
          {today_showtimes.length === 0 ? (
            <p className="text-gray-500">No showtimes today.</p>
          ) : (
            <div className="space-y-4">
              {today_showtimes.map((s) => {
                const percent = Math.round((Number(s.seats_taken) / Number(s.capacity)) * 100);
                return (
                  <div key={s.id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span>
                        {formatTime(s.show_time)} • {s.title} ({s.hall_name})
                      </span>
                      <span className="text-gray-500">
                        {s.seats_taken}/{s.capacity} • {percent}%
                      </span>
                    </div>
                    <div className="h-3 rounded bg-gray-200">
                      <div
                        className="h-3 rounded bg-red-700"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-4 text-lg font-bold">Recent bookings</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950 text-amber-400">
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Film</th>
                  <th className="p-3">Channel</th>
                  <th className="p-3">Total</th>
                  <th className="p-3">Booked</th>
                </tr>
              </thead>
              <tbody>
                {recent_bookings.length === 0 && (
                  <tr>
                    <td colSpan="6" className="p-4 text-center text-gray-500">
                      No bookings yet.
                    </td>
                  </tr>
                )}
                {recent_bookings.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-3">{r.id}</td>
                    <td className="p-3">{r.customer_name}</td>
                    <td className="p-3">{r.title}</td>
                    <td className="p-3">{r.channel}</td>
                    <td className="p-3">{formatPeso(r.total_amount)}</td>
                    <td className="p-3">
                      {formatDate(r.created_at.slice(0, 10))}
                      <br />
                      <span className="text-gray-500">{formatTime(r.created_at.slice(11))}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-4 text-lg font-bold">Stock alerts</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950 text-amber-400">
                <tr>
                  <th className="p-3">Item</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Level</th>
                </tr>
              </thead>
              <tbody>
                {stock_alerts.length === 0 && (
                  <tr>
                    <td colSpan="4" className="p-4 text-center text-gray-500">
                      All items are well stocked.
                    </td>
                  </tr>
                )}
                {stock_alerts.map((item) => (
                  <tr key={item.name} className="border-t">
                    <td className="p-3 font-medium">{item.name}</td>
                    <td className="p-3">{item.category}</td>
                    <td className="p-3">{item.stock}</td>
                    <td className="p-3">
                      <span className={`rounded px-2 py-1 text-xs font-medium ${levelBadge[item.stock_level]}`}>
                        {item.stock_level}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}