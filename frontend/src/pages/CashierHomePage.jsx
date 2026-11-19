import { Link } from "react-router-dom";
import CashierNav from "../components/CashierNav";
import { useAuth } from "../context/AuthContext";

const cards = [
  { to: "/cashier/tickets", title: "Sell Tickets", text: "Book seats for walk in customers." },
  { to: "/cashier/concessions", title: "Snack Bar", text: "Sell snacks, drinks, and merchandise." },
  { to: "/cashier/history", title: "History", text: "View counter sales and cancel bookings." }
];

export default function CashierHomePage() {
  const { user } = useAuth();

  return (
    <div>
      <CashierNav />
      <main className="mx-auto max-w-6xl p-6">
        <h1 className="text-3xl font-bold">Counter</h1>
        <p className="mt-1 text-gray-600">Welcome, {user.full_name}.</p>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="rounded-lg border-t-4 border-amber-400 bg-white p-6 shadow transition hover:-translate-y-1 hover:shadow-lg"
            >
              <h2 className="text-xl font-bold">{card.title}</h2>
              <p className="mt-2 text-gray-600">{card.text}</p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}