import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import CashierNav from "../components/CashierNav";
import { useAuth } from "../context/AuthContext";
import { formatTime, formatPeso, todayString } from "../utils/format";

const levelBadge = {
  Out: "bg-red-600 text-white",
  Low: "bg-red-100 text-red-800",
  Moderate: "bg-yellow-100 text-yellow-800"
};

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function Stat({ label, value, note }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow">
      <p className="text-sm text-gray-400">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </div>
  );
}

function Bar({ percent }) {
  return (
    <div className="h-2 rounded bg-gray-200">
      <div className="h-2 rounded bg-red-700" style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  );
}

function ActionButton({ to, children, primary }) {
  return (
    <Link
      to={to}
      className={`rounded-lg px-6 py-3 text-center font-semibold ${
        primary
          ? "bg-red-700 text-white hover:bg-red-800"
          : "border border-amber-400 text-amber-300 hover:bg-amber-400 hover:text-black"
      }`}
    >
      {children}
    </Link>
  );
}

// ---------- Counter ----------
function CounterHome() {
  const [showtimes, setShowtimes] = useState([]);
  const [sales, setSales] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const today = todayString();
        const [showResponse, salesResponse] = await Promise.all([
          api.get("/showtimes", { params: { date: today } }),
          api.get("/reservations", { params: { channel: "Counter" } })
        ]);
        setShowtimes(showResponse.data);
        setSales(
          salesResponse.data.filter(
            (r) => r.status === "Booked" && r.created_at.slice(0, 10) === today
          )
        );
      } catch (err) {
        console.error("Failed to load the counter home:", err);
        setError("Unable to load today's numbers.");
      }
    }
    load();
  }, []);

  const revenue = sales.reduce((sum, r) => sum + Number(r.total_amount), 0);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Counter sales today" value={sales.length} note="tickets sold at the counter" />
        <Stat label="Money collected today" value={formatPeso(revenue)} />
        <Stat label="Showtimes today" value={showtimes.length} />
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <ActionButton to="/cashier/tickets" primary>Sell tickets</ActionButton>
        <ActionButton to="/cashier/history">View history</ActionButton>
      </div>

      <section className="mt-8 rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-xl font-bold">Today's showtimes</h2>
        {error && <p className="text-red-600">{error}</p>}
        {showtimes.length === 0 && !error && (
          <p className="text-gray-400">No showtimes today.</p>
        )}
        <div className="space-y-4">
          {showtimes.map((s) => {
            const left = s.capacity - s.seats_taken;
            const ended = Number(s.has_ended) === 1;
            return (
              <div key={s.id} className={ended ? "opacity-50" : ""}>
                <div className="mb-1 flex flex-wrap justify-between gap-2 text-sm">
                  <span>
                    <strong>{formatTime(s.show_time)}</strong> • {s.title} ({s.rating}) • {s.hall_name}
                  </span>
                  <span className="text-gray-400">
                    {ended ? "Ended" : left === 0 ? "Sold out" : `${left} seats left`}
                  </span>
                </div>
                <Bar percent={(s.seats_taken / s.capacity) * 100} />
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

// ---------- Snack Bar ----------
function SnackHome() {
  const [sales, setSales] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [salesResponse, itemsResponse] = await Promise.all([
          api.get("/sales", { params: { date: todayString() } }),
          api.get("/inventory")
        ]);
        setSales(salesResponse.data.filter((s) => s.status === "Completed"));
        setAlerts(
          itemsResponse.data
            .filter((item) => item.category !== "Supply" && item.stock_level !== "Good")
            .sort((a, b) => a.stock - b.stock)
        );
      } catch (err) {
        console.error("Failed to load the snack bar home:", err);
        setError("Unable to load today's numbers.");
      }
    }
    load();
  }, []);

  const total = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Sales today" value={formatPeso(total)} />
        <Stat label="Orders today" value={sales.length} />
        <Stat
          label="Items to restock"
          value={alerts.length}
          note={alerts.length > 0 ? "Low, moderate, or out of stock" : "All items are well stocked"}
        />
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <ActionButton to="/cashier/concessions" primary>Open the snack bar</ActionButton>
        <ActionButton to="/cashier/history">View today's sales</ActionButton>
      </div>

      <section className="mt-8 rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-xl font-bold">Stock alerts</h2>
        {error && <p className="text-red-600">{error}</p>}
        {alerts.length === 0 && !error && (
          <p className="text-gray-400">Everything is well stocked.</p>
        )}
        <div className="divide-y divide-neutral-800">
          {alerts.slice(0, 8).map((item) => (
            <div key={item.id} className="flex items-center justify-between py-3 text-sm">
              <span>
                <span className="font-medium">{item.name}</span>
                <span className="ml-2 text-gray-400">{item.category}</span>
              </span>
              <span className="flex items-center gap-3">
                <span>{item.stock} left</span>
                <span className={`rounded px-2 py-1 text-xs font-medium ${levelBadge[item.stock_level]}`}>
                  {item.stock_level}
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

// ---------- Usher ----------
function UsherHome() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const response = await api.get("/checkin/summary");
        setSummary(response.data);
      } catch (err) {
        console.error("Failed to load the check-in home:", err);
        setError("Unable to load today's numbers.");
      }
    }
    load();
  }, []);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Online and counter bookings today" value={summary ? summary.total : "-"} />
        <Stat label="Checked in" value={summary ? summary.checked_in : "-"} />
        <Stat
          label="Still to arrive"
          value={summary ? summary.total - summary.checked_in : "-"}
        />
      </div>

      <div className="mt-6">
        <ActionButton to="/cashier/checkin" primary>Open check-in</ActionButton>
      </div>

      <section className="mt-8 rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-xl font-bold">Today's screenings</h2>
        {error && <p className="text-red-600">{error}</p>}
        {summary && summary.showtimes.length === 0 && (
          <p className="text-gray-400">No showtimes today.</p>
        )}
        <div className="space-y-4">
          {summary &&
            summary.showtimes.map((s) => {
              const bookings = Number(s.bookings);
              const checkedIn = Number(s.checked_in);
              return (
                <div key={s.id}>
                  <div className="mb-1 flex flex-wrap justify-between gap-2 text-sm">
                    <span>
                      <strong>{formatTime(s.show_time)}</strong> • {s.title} • {s.hall_name}
                    </span>
                    <span className="text-gray-400">
                      {checkedIn} of {bookings} checked in
                    </span>
                  </div>
                  <Bar percent={bookings > 0 ? (checkedIn / bookings) * 100 : 0} />
                </div>
              );
            })}
        </div>
      </section>
    </>
  );
}

const STATIONS = {
  counter: { title: "Counter", text: "Sell tickets to walk in customers.", Home: CounterHome },
  snack: { title: "Snack Bar", text: "Sell snacks, drinks, and merchandise.", Home: SnackHome },
  usher: { title: "Check-in", text: "Check customers in at the cinema door.", Home: UsherHome }
};

export default function CashierHomePage() {
  const { user } = useAuth();
  const station = STATIONS[user?.station];

  return (
    <div>
      <CashierNav />
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        {!station ? (
          <p className="text-gray-400">
            Your account was updated. Please log out and log in again.
          </p>
        ) : (
          <>
            <p className="text-sm text-gray-400">
              {greeting()}, {user.full_name}
            </p>
            <h1 className="mb-1 text-3xl font-bold">{station.title}</h1>
            <p className="mb-6 text-gray-400">{station.text}</p>
            <station.Home />
          </>
        )}
      </main>
    </div>
  );
}