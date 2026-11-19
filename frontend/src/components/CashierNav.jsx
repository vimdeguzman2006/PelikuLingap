import { NavLink } from "react-router-dom";

const links = [
  { to: "/cashier", label: "Home", end: true },
  { to: "/cashier/tickets", label: "Sell Tickets" },
  { to: "/cashier/concessions", label: "Snack Bar" },
  { to: "/cashier/history", label: "History" }
];

export default function CashierNav() {
  return (
    <div className="border-b bg-white">
      <div className="mx-auto flex max-w-6xl gap-2 px-6 py-3">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `rounded px-4 py-2 text-sm font-medium ${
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