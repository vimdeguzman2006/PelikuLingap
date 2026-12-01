import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { isAdminRole } from "../utils/roles";

const STATION_LABELS = { counter: "Counter", snack: "Snack Bar", usher: "Check-in" };

export default function Navbar() {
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

  // The admin panel has its own sidebar
  if (pathname.startsWith("/admin")) return null;

  // The links that show for the current visitor
  const links = [
    { to: "/", label: "Home" },
    { to: "/promos", label: "Promos" },
    { to: "/about", label: "About" }
  ];
  if (isAdminRole(user)) links.push({ to: "/admin", label: "Admin" });
  if (user?.role === "cashier") {
    links.push({ to: "/cashier", label: STATION_LABELS[user.station] || "Staff" });
  }
  if (user?.role === "customer") links.push({ to: "/profile", label: "Profile" });

  return (
    <header className="bg-neutral-950">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <Link to="/" className="text-2xl font-bold text-amber-400">
          PelikuLingap
        </Link>

        {/* Computer menu */}
        <nav className="hidden items-center gap-5 text-white md:flex">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="hover:text-amber-400">
              {link.label}
            </Link>
          ))}

          {user ? (
            <>
              <span className="text-sm text-gray-400">
                {user.full_name} ({user.role})
              </span>
              <button
                onClick={handleLogout}
                className="rounded border border-amber-400 px-3 py-1 text-amber-400 hover:bg-amber-400 hover:text-black"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:text-amber-400">Login</Link>
              <Link
                to="/register"
                className="rounded bg-red-700 px-3 py-1 hover:bg-red-800"
              >
                Register
              </Link>
            </>
          )}
        </nav>

        {/* Phone menu button */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label="Menu"
          aria-expanded={open}
          className="rounded p-2 text-white md:hidden"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {open ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Phone menu */}
      {open && (
        <nav className="border-t border-neutral-800 px-4 pb-4 text-white md:hidden">
          <div className="flex flex-col">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="border-b border-neutral-800 py-3 hover:text-amber-400"
              >
                {link.label}
              </Link>
            ))}
          </div>

          {user ? (
            <div className="mt-4">
              <p className="text-sm text-gray-400">
                {user.full_name} ({user.role})
              </p>
              <button
                onClick={handleLogout}
                className="mt-3 w-full rounded border border-amber-400 py-2 text-amber-400 hover:bg-amber-400 hover:text-black"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link to="/login" className="rounded border border-amber-400 py-2 text-center text-amber-400">
                Login
              </Link>
              <Link to="/register" className="rounded bg-red-700 py-2 text-center">
                Register
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}