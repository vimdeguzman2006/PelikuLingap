import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ALLOWED = ["/complete-profile", "/terms"];

export default function BirthdateGate({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (user?.role === "customer" && !user.birth_date && !ALLOWED.includes(pathname)) {
    return <Navigate to="/complete-profile" replace />;
  }

  return children;
}