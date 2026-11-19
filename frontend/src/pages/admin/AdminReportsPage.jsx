import { useEffect, useState } from "react";
import api from "../../services/api";
import { formatDate, formatTime, formatPeso, todayString } from "../../utils/format";

const TABS = [
  { key: "films", label: "Film Revenue", note: "Joins films, showtimes and reserved seats." },
  { key: "occupancy", label: "Seat Occupancy", note: "Joins showtimes, films, cinema halls and reserved seats." },
  { key: "channels", label: "Channels and Cashiers", note: "Joins reservations, users and sales." },
  { key: "concessions", label: "Snack Sales", note: "Joins inventory items, sale items and sales." }
];

// Turns the loaded report into rows for a CSV file (null when there is nothing to export)
function buildCsv(tab, data) {
  if (!data) return null;

  if (tab === "films") {
    return {
      file: "film-revenue.csv",
      headers: ["Film", "Genre", "Showtimes", "Tickets sold", "Revenue"],
      rows: data.map((r) => [r.title, r.genre, r.showtimes, r.tickets_sold, r.revenue])
    };
  }
  if (tab === "occupancy") {
    return {
      file: "seat-occupancy.csv",
      headers: ["Film", "Cinema hall", "Date", "Time", "Seats taken", "Capacity", "Occupancy %"],
      rows: data.map((r) => [
        r.title, r.hall_name, r.show_date, r.show_time,
        r.seats_taken, r.capacity, r.occupancy_percent
      ])
    };
  }
  if (tab === "channels") {
    return {
      file: "cashier-sales.csv",
      headers: ["Cashier", "Ticket orders", "Ticket revenue", "Snack revenue", "Total"],
      rows: data.cashiers.map((c) => [
        c.cashier_name, c.ticket_orders, c.ticket_revenue, c.concession_revenue,
        Number(c.ticket_revenue) + Number(c.concession_revenue)
      ])
    };
  }
  return {
    file: "snack-sales.csv",
    headers: ["Item", "Category", "Units sold", "Revenue", "Stock left"],
    rows: data.map((r) => [r.name, r.category, r.units_sold, r.revenue, r.stock])
  };
}

function downloadCsv({ file, headers, rows }) {
  const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const lines = [headers, ...rows].map((row) => row.map(quote).join(","));
  const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminReportsPage() {
  const [tab, setTab] = useState("films");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState(todayString());
  // The loaded data is saved together with the tab it belongs to
  const [report, setReport] = useState({ tab: null, data: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadReport() {
      try {
        setLoading(true);
        setError("");

        let response;
        if (tab === "films") {
          response = await api.get("/reports/films-revenue", {
            params: { from: from || undefined, to: to || undefined }
          });
        } else if (tab === "occupancy") {
          response = await api.get("/reports/occupancy", {
            params: { date: date || undefined }
          });
        } else if (tab === "channels") {
          response = await api.get("/reports/channels");
        } else {
          response = await api.get("/reports/concessions", {
            params: { from: from || undefined, to: to || undefined }
          });
        }

        if (!cancelled) setReport({ tab, data: response.data });
      } catch (err) {
        console.error("Failed to load report:", err);
        if (!cancelled) setError("Unable to load this report.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadReport();
    return () => {
      cancelled = true;
    };
  }, [tab, from, to, date]);

  // Only draw a report when its data belongs to the tab that is open
  const data = report.tab === tab ? report.data : null;

  const csv = buildCsv(tab, data);
  const currentTab = TABS.find((t) => t.key === tab);

  const sum = (rows, field) => rows.reduce((total, r) => total + Number(r[field] || 0), 0);

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Reports</h1>

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded px-4 py-2 font-medium ${
              tab === t.key
                ? "bg-red-700 text-white"
                : "bg-white text-gray-700 shadow hover:bg-gray-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-lg bg-white p-5 shadow">
        <p className="mb-4 text-sm text-gray-500">{currentTab.note}</p>

        {/* Filters */}
        <div className="mb-4 flex flex-wrap items-end gap-3">
          {(tab === "films" || tab === "concessions") && (
            <>
              <label className="text-sm">
                <span className="mb-1 block text-gray-500">
                  {tab === "films" ? "Show date from" : "Sale date from"}
                </span>
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="rounded border p-2"
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-gray-500">To</span>
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="rounded border p-2"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setFrom("");
                  setTo("");
                }}
                className="rounded bg-gray-200 px-4 py-2 hover:bg-gray-300"
              >
                Clear
              </button>
            </>
          )}

          {tab === "occupancy" && (
            <>
              <label className="text-sm">
                <span className="mb-1 block text-gray-500">Show date</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded border p-2"
                />
              </label>
              <button
                type="button"
                onClick={() => setDate("")}
                className="rounded bg-gray-200 px-4 py-2 hover:bg-gray-300"
              >
                All dates
              </button>
            </>
          )}

          {csv && csv.rows.length > 0 && (
            <button
              type="button"
              onClick={() => downloadCsv(csv)}
              className="ml-auto rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
            >
              Export CSV
            </button>
          )}
        </div>

        {loading && <p>Loading...</p>}
        {error && <p className="text-red-600">{error}</p>}

        {/* Film revenue */}
        {data && tab === "films" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950 text-amber-400">
                <tr>
                  <th className="p-3">Film</th>
                  <th className="p-3">Genre</th>
                  <th className="p-3">Showtimes</th>
                  <th className="p-3">Tickets sold</th>
                  <th className="p-3">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.length === 0 && (
                  <tr>
                    <td colSpan="5" className="p-4 text-center text-gray-500">
                      No data for this period.
                    </td>
                  </tr>
                )}
                {data.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-3 font-medium">{r.title}</td>
                    <td className="p-3">{r.genre}</td>
                    <td className="p-3">{r.showtimes}</td>
                    <td className="p-3">{r.tickets_sold}</td>
                    <td className="p-3">{formatPeso(r.revenue)}</td>
                  </tr>
                ))}
              </tbody>
              {data.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 font-bold">
                    <td className="p-3" colSpan="2">Total</td>
                    <td className="p-3">{sum(data, "showtimes")}</td>
                    <td className="p-3">{sum(data, "tickets_sold")}</td>
                    <td className="p-3">{formatPeso(sum(data, "revenue"))}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}

        {/* Seat occupancy */}
        {data && tab === "occupancy" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950 text-amber-400">
                <tr>
                  <th className="p-3">Film</th>
                  <th className="p-3">Cinema Hall</th>
                  <th className="p-3">Show</th>
                  <th className="p-3">Seats</th>
                  <th className="p-3">Occupancy</th>
                </tr>
              </thead>
              <tbody>
                {data.length === 0 && (
                  <tr>
                    <td colSpan="5" className="p-4 text-center text-gray-500">
                      No showtimes for this date.
                    </td>
                  </tr>
                )}
                {data.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-3 font-medium">{r.title}</td>
                    <td className="p-3">{r.hall_name}</td>
                    <td className="p-3">
                      {formatDate(r.show_date)} {formatTime(r.show_time)}
                    </td>
                    <td className="p-3">
                      {r.seats_taken} / {r.capacity}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-32 rounded bg-gray-200">
                          <div
                            className="h-3 rounded bg-red-700"
                            style={{ width: `${Math.min(Number(r.occupancy_percent), 100)}%` }}
                          />
                        </div>
                        <span>{Number(r.occupancy_percent)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Channels and cashiers */}
        {data && tab === "channels" && (
          <div className="space-y-8">
            <div>
              <h2 className="mb-2 text-lg font-bold">Online vs counter</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-950 text-amber-400">
                    <tr>
                      <th className="p-3">Channel</th>
                      <th className="p-3">Reservations</th>
                      <th className="p-3">Tickets</th>
                      <th className="p-3">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.channels.length === 0 && (
                      <tr>
                        <td colSpan="4" className="p-4 text-center text-gray-500">
                          No bookings yet.
                        </td>
                      </tr>
                    )}
                    {data.channels.map((c) => (
                      <tr key={c.channel} className="border-t">
                        <td className="p-3 font-medium">{c.channel}</td>
                        <td className="p-3">{c.reservations}</td>
                        <td className="p-3">{Number(c.tickets)}</td>
                        <td className="p-3">{formatPeso(c.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h2 className="mb-2 text-lg font-bold">Cashier sales</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-950 text-amber-400">
                    <tr>
                      <th className="p-3">Cashier</th>
                      <th className="p-3">Ticket orders</th>
                      <th className="p-3">Ticket revenue</th>
                      <th className="p-3">Snack revenue</th>
                      <th className="p-3">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.cashiers.length === 0 && (
                      <tr>
                        <td colSpan="5" className="p-4 text-center text-gray-500">
                          No cashiers found.
                        </td>
                      </tr>
                    )}
                    {data.cashiers.map((c) => (
                      <tr key={c.cashier_name} className="border-t">
                        <td className="p-3 font-medium">{c.cashier_name}</td>
                        <td className="p-3">{c.ticket_orders}</td>
                        <td className="p-3">{formatPeso(c.ticket_revenue)}</td>
                        <td className="p-3">{formatPeso(c.concession_revenue)}</td>
                        <td className="p-3 font-semibold">
                          {formatPeso(Number(c.ticket_revenue) + Number(c.concession_revenue))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Snack sales per item */}
        {data && tab === "concessions" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-950 text-amber-400">
                <tr>
                  <th className="p-3">Item</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Units sold</th>
                  <th className="p-3">Revenue</th>
                  <th className="p-3">Stock left</th>
                </tr>
              </thead>
              <tbody>
                {data.length === 0 && (
                  <tr>
                    <td colSpan="5" className="p-4 text-center text-gray-500">
                      No snack sales for this period.
                    </td>
                  </tr>
                )}
                {data.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-3 font-medium">{r.name}</td>
                    <td className="p-3">{r.category}</td>
                    <td className="p-3">{Number(r.units_sold)}</td>
                    <td className="p-3">{formatPeso(r.revenue)}</td>
                    <td className="p-3">{r.stock}</td>
                  </tr>
                ))}
              </tbody>
              {data.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 font-bold">
                    <td className="p-3" colSpan="2">Total</td>
                    <td className="p-3">{sum(data, "units_sold")}</td>
                    <td className="p-3">{formatPeso(sum(data, "revenue"))}</td>
                    <td className="p-3"></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>
    </div>
  );
}