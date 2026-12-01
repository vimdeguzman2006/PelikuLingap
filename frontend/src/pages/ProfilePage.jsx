import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import ProfileDetailsTab from "../components/profile/ProfileDetailsTab";
import PaymentMethodsTab from "../components/profile/PaymentMethodsTab";
import MyBookingsTab from "../components/profile/MyBookingsTab";
import { formatDate } from "../utils/format";

const TABS = [
  { key: "bookings", label: "My Tickets" },
  { key: "details", label: "My Details" },
  { key: "payments", label: "Payment Methods" }
];

export default function ProfilePage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [joined, setJoined] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await api.get("/profile");
        setJoined(response.data.created_at.slice(0, 10));
      } catch (err) {
        console.error("Failed to load profile:", err);
      }
    }
    loadProfile();
  }, []);

  const requested = params.get("tab");
  const tab = TABS.some((t) => t.key === requested) ? requested : "bookings";

  const initials = (user?.full_name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6">
      <header className="flex items-center gap-4 rounded-xl bg-white p-5 shadow sm:p-6">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-600 text-xl font-bold text-black">
          {initials}
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{user?.full_name}</h1>
          <p className="truncate text-sm text-gray-400">{user?.email}</p>
          {joined && (
            <p className="mt-1 text-xs text-gray-500">Member since {formatDate(joined)}</p>
          )}
        </div>
      </header>

      <div className="mt-6 grid gap-6 md:grid-cols-[210px_1fr]">
        <nav className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setParams({ tab: t.key })}
              className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-3 text-left font-medium transition ${
                tab === t.key
                  ? "bg-red-700 text-white"
                  : "bg-white text-gray-300 hover:bg-gray-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <section className="min-w-0">
          {tab === "bookings" && <MyBookingsTab />}
          {tab === "details" && <ProfileDetailsTab />}
          {tab === "payments" && <PaymentMethodsTab />}
        </section>
      </div>
    </main>
  );
}