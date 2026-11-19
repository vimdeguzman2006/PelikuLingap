import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/films", label: "Films" },
  { to: "/admin/halls", label: "Cinema Halls" },
  { to: "/admin/showtimes", label: "Showtimes" },
  { to: "/admin/reservations", label: "Reservations" },
  { to: "/admin/inventory", label: "Inventory" },
  { to: "/admin/sales", label: "Snack Sales" },
  { to: "/admin/reports", label: "Reports" },
  { to: "/admin/logs", label: "Activity Logs" },
  { to: "/admin/users", label: "Users" }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col bg-neutral-950 text-white">
        <div className="border-b border-neutral-800 px-5 py-5">
          <h1 className="text-xl font-bold text-amber-400">PelikuLingap</h1>
          <p className="text-xs text-gray-400">Admin Panel</p>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `block rounded px-4 py-2 text-sm font-medium ${
                  isActive
                    ? "bg-red-700 text-white"
                    : "text-gray-300 hover:bg-neutral-800"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-neutral-800 p-4 text-sm">
          <p className="text-gray-300">{user.full_name}</p>
          <button
            onClick={handleLogout}
            className="mt-2 w-full rounded border border-amber-400 py-1 text-amber-400 hover:bg-amber-400 hover:text-black"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-x-auto bg-neutral-100 p-6">
        <Outlet />
      </main>
    </div>
  );
}