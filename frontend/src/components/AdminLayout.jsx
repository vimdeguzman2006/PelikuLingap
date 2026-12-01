import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/films", label: "Films" },
  { to: "/admin/halls", label: "Cinema Halls" },
  { to: "/admin/showtimes", label: "Showtimes" },
  { to: "/admin/promos", label: "Promos" },
  { to: "/admin/reservations", label: "Reservations" },
  { to: "/admin/inventory", label: "Inventory" },
  { to: "/admin/combos", label: "Snack Combos" },
  { to: "/admin/sales", label: "Snack Sales" },
  { to: "/admin/reports", label: "Reports" },
  { to: "/admin/logs", label: "Activity Logs" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/admins", label: "Admin Accounts", superOnly: true },
  { to: "/admin/account", label: "My Password" }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // The phone menu closes whenever you go to another page
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const isSuper = user?.role === "superadmin";
  const visibleLinks = links.filter((link) => !link.superOnly || isSuper);

  return (
    <div className="min-h-screen lg:flex">
      {/* Top bar on phones and tablets */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-neutral-800 bg-[#0a0a0c] px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="rounded p-1 text-white"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <span className="font-bold text-amber-400">PelikuLingap</span>
        <span className="w-8" />
      </div>

      {/* Dark layer behind the open menu */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col overflow-y-auto border-r border-neutral-800 bg-[#0a0a0c] text-white transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-60 lg:shrink-0 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-start justify-between border-b border-neutral-800 px-5 py-5">
          <div>
            <p className="text-xl font-bold text-amber-400">PelikuLingap</p>
            <p className="text-xs text-gray-400">
              {isSuper ? "Superadmin Panel" : "Admin Panel"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="rounded p-1 text-gray-400 hover:text-white lg:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {visibleLinks.map((link) => (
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
          <p className="text-gray-300">{user?.full_name}</p>
          <button
            onClick={handleLogout}
            className="mt-2 w-full rounded border border-amber-400 py-1 text-amber-400 hover:bg-amber-400 hover:text-black"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}