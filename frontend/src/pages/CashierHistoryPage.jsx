import { useEffect, useState } from "react";
import api from "../services/api";
import CashierNav from "../components/CashierNav";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatTime, formatPeso, todayString } from "../utils/format";

export default function CashierHistoryPage() {
  const { user } = useAuth();
  const station = user?.station;

  const [tickets, setTickets] = useState([]);
  const [sales, setSales] = useState([]);
  const [ticketSearch, setTicketSearch] = useState("");
  const [ticketStatus, setTicketStatus] = useState("");
  const [saleDate, setSaleDate] = useState(todayString());
  const [error, setError] = useState("");

  async function loadTickets() {
    try {
      const response = await api.get("/reservations", {
        params: { channel: "Counter" }
      });
      setTickets(response.data);
    } catch (err) {
      console.error("Failed to load tickets:", err);
      setError("Unable to load ticket sales.");
    }
  }

  async function loadSales() {
    try {
      const response = await api.get("/sales", { params: { date: saleDate } });
      setSales(response.data);
    } catch (err) {
      console.error("Failed to load sales:", err);
      setError("Unable to load snack sales.");
    }
  }

  // Counter cashiers load tickets
  useEffect(() => {
    if (station === "counter") loadTickets();
  }, [station]);

  // Snack bar cashiers load sales
  useEffect(() => {
    if (station === "snack") loadSales();
  }, [station, saleDate]);

  const filteredTickets = tickets.filter(
    (t) =>
      (ticketStatus === "" || t.status === ticketStatus) &&
      `${t.reference_code || ""} ${t.customer_name} ${t.title}`
        .toLowerCase()
        .includes(ticketSearch.toLowerCase())
  );

  // Cancelled sales don't count toward the day's total
  const salesTotal = sales
    .filter((s) => s.status === "Completed")
    .reduce((sum, s) => sum + Number(s.total_amount), 0);

  return (
    <div>
      <CashierNav />
      <main className="mx-auto max-w-6xl p-6">
        <h1 className="mb-2 text-3xl font-bold">History</h1>
        <p className="mb-4 text-sm text-gray-500">
          Cancelling a ticket or a sale is handled by the admin.
        </p>

        {error && <p className="mb-3 text-red-600">{error}</p>}

        {station === "counter" && (
          <section className="rounded-lg bg-white p-5 shadow">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Counter Ticket Sales</h2>
              <div className="flex gap-3">
                <input
                  value={ticketSearch}
                  onChange={(e) => setTicketSearch(e.target.value)}
                  placeholder="Search code, customer or film..."
                  className="rounded border px-3 py-2"
                />
                <select
                  value={ticketStatus}
                  onChange={(e) => setTicketStatus(e.target.value)}
                  className="rounded border px-3 py-2"
                >
                  <option value="">All</option>
                  <option value="Booked">Booked</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-950 text-amber-400">
                  <tr>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Film</th>
                    <th className="p-3">Show</th>
                    <th className="p-3">Seats</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.length === 0 && (
                    <tr>
                      <td colSpan="7" className="p-4 text-center text-gray-500">
                        No ticket sales found.
                      </td>
                    </tr>
                  )}
                  {filteredTickets.map((t) => (
                    <tr key={t.id} className="border-t">
                      <td className="p-3 whitespace-nowrap font-mono text-xs">
                        {t.reference_code || `#${t.id}`}
                      </td>
                      <td className="p-3">{t.customer_name}</td>
                      <td className="p-3">{t.title}</td>
                      <td className="p-3">
                        {formatDate(t.show_date)} {formatTime(t.show_time)}
                        <br />
                        <span className="text-gray-500">{t.hall_name}</span>
                      </td>
                      <td className="p-3">{t.seats || "-"}</td>
                      <td className="p-3">{formatPeso(t.total_amount)}</td>
                      <td className="p-3">
                        <span
                          className={`rounded px-2 py-1 text-xs font-medium ${
                            t.status === "Booked"
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {station === "snack" && (
          <section className="rounded-lg bg-white p-5 shadow">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Snack Bar Sales</h2>
              <input
                type="date"
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
                className="rounded border px-3 py-2"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-950 text-amber-400">
                  <tr>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Time</th>
                    <th className="p-3">Items</th>
                    <th className="p-3">Cashier</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.length === 0 && (
                    <tr>
                      <td colSpan="6" className="p-4 text-center text-gray-500">
                        No snack bar sales on this date.
                      </td>
                    </tr>
                  )}
                  {sales.map((s) => (
                    <tr key={s.id} className="border-t">
                      <td className="p-3 whitespace-nowrap font-mono text-xs">
                        {s.reference_code || `#${s.id}`}
                      </td>
                      <td className="p-3">{formatTime(s.created_at.slice(11))}</td>
                      <td className="p-3">{s.items}</td>
                      <td className="p-3">{s.cashier_name}</td>
                      <td className="p-3">{formatPeso(s.total_amount)}</td>
                      <td className="p-3">
                        <span
                          className={`rounded px-2 py-1 text-xs font-medium ${
                            s.status === "Completed"
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-4 text-right text-lg font-bold">
              Total for the day: {formatPeso(salesTotal)}
            </p>
          </section>
        )}
      </main>
    </div>
  );
}