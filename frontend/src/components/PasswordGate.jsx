import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ALLOWED = ["/change-password", "/terms", "/login"];

export default function PasswordGate({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (user?.must_change_password && !ALLOWED.includes(pathname)) {
    return <Navigate to="/change-password" replace />;
  }

  return children;
}