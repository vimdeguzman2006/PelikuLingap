import { useEffect, useState } from "react";
import api from "../../services/api";
import { formatDate, formatTime } from "../../utils/format";

// Friendly names for the action codes saved in the database

const ACTION_LABELS = {
  LOGIN: "Login",
  REGISTER: "Registration",
  ADD_BIRTHDATE: "Birthdate added",
  BIRTHDATE_CHANGED: "Birthdate changed",
  PROFILE_UPDATED: "Profile updated",
  EMAIL_CHANGED: "Email changed",
  PASSWORD_CHANGED: "Password changed",
  PASSWORD_RESET: "Password reset by admin",
  PASSWORD_RESET_REQUESTED: "Password reset requested",
  PASSWORD_RESET_DONE: "Password reset by email code",
  PAYMENT_ADDED: "Payment method added",
  PAYMENT_UPDATED: "Payment method edited",
  PAYMENT_REMOVED: "Payment method removed",
  ACCOUNT_DELETED: "Account deleted",
  ACCOUNT_RESTORED: "Account restored",
  BOOK_TICKETS: "Ticket booking",
  CANCEL_RESERVATION: "Reservation cancelled",
  COUNTER_SALE: "Snack bar sale",
  CANCEL_SALE: "Sale cancelled",
  ADD_FILM: "Film added",
  EDIT_FILM: "Film edited",
  DELETE_FILM: "Film deleted",
  ADD_HALL: "Cinema hall added",
  EDIT_HALL: "Cinema hall edited",
  DELETE_HALL: "Cinema hall deleted",
  ADD_SHOWTIME: "Showtime added",
  EDIT_SHOWTIME: "Showtime edited",
  DELETE_SHOWTIME: "Showtime deleted",
  ADD_ITEM: "Item added",
  EDIT_ITEM: "Item edited",
  RESTOCK_ITEM: "Item restocked",
  DELETE_ITEM: "Item deleted",
  CREATE_USER: "Cashier created",
  UPDATE_USER: "User updated",
  USER_DEACTIVATED: "Account deactivated",
  USER_REACTIVATED: "Account reactivated",
  DELETE_USER: "User deleted",
  ADMIN_DELETED: "Admin deleted",
  PROMO_CREATED: "Promo created",
  PROMO_UPDATED: "Promo edited",
  PROMO_ACTIVATED: "Promo turned on",
  PROMO_DEACTIVATED: "Promo turned off",
  CHECK_IN: "Ticket checked in",
  CHECK_IN_REJECTED: "Ticket turned away",
  COMBO_CREATED: "Combo created",
  COMBO_UPDATED: "Combo edited",
  COMBO_ACTIVATED: "Combo turned on",
  COMBO_DEACTIVATED: "Combo turned off"
};

// Badge color by kind of action
function actionStyle(action) {
  if (
    action.includes("CANCEL") ||
    action.includes("DELETE") ||
    action.includes("DEACTIVATED") ||
    action.includes("REJECTED")
  ) {
    return "bg-red-100 text-red-800";
  }
  if (action === "LOGIN" || action === "REGISTER") {
    return "bg-blue-100 text-blue-800";
  }
  if (action.includes("BOOK") || action.includes("SALE")) {
    return "bg-green-100 text-green-800";
  }
  return "bg-amber-100 text-amber-800";
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [date, setDate] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadLogs() {
      try {
        setLoading(true);
        setError("");
        const response = await api.get("/logs", {
          params: {
            search: search || undefined,
            action: action || undefined,
            date: date || undefined
          }
        });
        if (!cancelled) setLogs(response.data);
      } catch (err) {
        console.error("Failed to load logs:", err);
        if (!cancelled) setError("Unable to load the activity logs.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    // Wait a moment after typing so we don't ask the server on every letter
    const timer = setTimeout(loadLogs, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, action, date, refresh]);

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Activity Logs</h1>

      <div className="rounded-lg bg-white p-5 shadow">
        <div className="mb-4 grid gap-3 md:grid-cols-5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user or details..."
            className="rounded border p-3"
          />
          <select
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Actions</option>
            {Object.entries(ACTION_LABELS).map(([code, label]) => (
              <option key={code} value={code}>{label}</option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded border p-3"
          />
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setAction("");
              setDate("");
            }}
            className="rounded bg-gray-200 p-3 hover:bg-gray-300"
          >
            Clear Filters
          </button>
          <button
            type="button"
            onClick={() => setRefresh((n) => n + 1)}
            className="rounded bg-red-700 p-3 text-white hover:bg-red-800"
          >
            Refresh
          </button>
        </div>

        <p className="mb-3 text-sm text-gray-500">
          {loading ? "Loading..." : `Showing the latest ${logs.length} entries (up to 200).`}
        </p>
        {error && <p className="mb-3 text-red-600">{error}</p>}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950 text-amber-400">
              <tr>
                <th className="p-3">When</th>
                <th className="p-3">User</th>
                <th className="p-3">Action</th>
                <th className="p-3">Details</th>
              </tr>
            </thead>
            <tbody>
              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan="4" className="p-4 text-center text-gray-500">
                    No activity found.
                  </td>
                </tr>
              )}
              {logs.map((log) => (
                <tr key={log.id} className="border-t align-top">
                  <td className="p-3 whitespace-nowrap">
                    {formatDate(log.created_at.slice(0, 10))}
                    <br />
                    <span className="text-gray-500">{formatTime(log.created_at.slice(11))}</span>
                  </td>
                  <td className="p-3">
                    {log.user_name || "Deleted account"}
                    {log.role && (
                      <span className="block text-xs capitalize text-gray-500">{log.role}</span>
                    )}
                  </td>
                  <td className="p-3">
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium ${actionStyle(log.action)}`}
                    >
                      {ACTION_LABELS[log.action] || log.action}
                    </span>
                  </td>
                  <td className="p-3">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}