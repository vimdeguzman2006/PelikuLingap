import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Each station only sees its own pages
const LINKS = {
  counter: [
    { to: "/cashier", label: "Home", end: true },
    { to: "/cashier/tickets", label: "Sell Tickets" },
    { to: "/cashier/history", label: "History" }
  ],
  snack: [
    { to: "/cashier", label: "Home", end: true },
    { to: "/cashier/concessions", label: "Snack Bar" },
    { to: "/cashier/history", label: "History" }
  ],
  usher: [
    { to: "/cashier", label: "Home", end: true },
    { to: "/cashier/checkin", label: "Check-in" }
  ]
};

export default function CashierNav() {
  const { user } = useAuth();
  const links = LINKS[user?.station] || [];

  return (
    <div className="border-b bg-white">
      <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 sm:px-6">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `shrink-0 whitespace-nowrap rounded px-4 py-2 text-sm font-medium ${
                isActive
                  ? "bg-red-700 text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </div>
    </div>
  );
}