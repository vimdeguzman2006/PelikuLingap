import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
    const navigate = useNavigate();
  const { pathname } = useLocation();

  function handleLogout() {
    logout();
    navigate("/");
  }

  // The admin panel has its own sidebar
  if (pathname.startsWith("/admin")) return null;

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="bg-neutral-950">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link to="/" className="text-2xl font-bold text-amber-400">
          PelikuLingap
        </Link>

        <nav className="flex items-center gap-5 text-white">
          <Link to="/" className="hover:text-amber-400">Home</Link>

          {user?.role === "admin" && (
            <Link to="/admin" className="hover:text-amber-400">Admin</Link>
          )}
          {user?.role === "cashier" && (
            <Link to="/cashier" className="hover:text-amber-400">Counter</Link>
          )}

            {user?.role === "customer" && (
            <Link to="/my-bookings" className="hover:text-amber-400">My Bookings</Link>
          )}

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
      </div>
    </header>
  );
}