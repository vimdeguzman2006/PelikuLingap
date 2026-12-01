import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ roles, stations, children }) {
  const { user, logout } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  // A superadmin can open anything an admin can
  const allowed =
    roles.includes(user.role) || (user.role === "superadmin" && roles.includes("admin"));
  if (!allowed) return <Navigate to="/" replace />;

  // Cashiers also need the right station for the page
  if (user.role === "cashier" && stations) {
    if (!user.station) {
      return (
        <div className="mx-auto mt-12 max-w-md rounded-lg bg-white p-8 text-center shadow">
          <p className="mb-4">Your account was updated. Please log in again.</p>
          <button
            onClick={logout}
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800"
          >
            Log out
          </button>
        </div>
      );
    }
    if (!stations.includes(user.station)) {
      return <Navigate to="/cashier" replace />;
    }
  }

  return children;
}