import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/AdminLayout";
import BirthdateGate from "./components/BirthdateGate";
import PasswordGate from "./components/PasswordGate";
import HomePage from "./pages/HomePage";
import FilmPage from "./pages/FilmPage";
import PromosPage from "./pages/PromosPage";
import BookingPage from "./pages/BookingPage";
import ProfilePage from "./pages/ProfilePage";
import CompleteProfilePage from "./pages/CompleteProfilePage";
import ForcePasswordPage from "./pages/ForcePasswordPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import TermsPage from "./pages/TermsPage";
import CashierHomePage from "./pages/CashierHomePage";
import CounterTicketsPage from "./pages/CounterTicketsPage";
import ConcessionsPage from "./pages/ConcessionsPage";
import CashierHistoryPage from "./pages/CashierHistoryPage";
import CheckInPage from "./pages/CheckInPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminFilmsPage from "./pages/admin/AdminFilmsPage";
import AdminHallsPage from "./pages/admin/AdminHallsPage";
import AdminShowtimesPage from "./pages/admin/AdminShowtimesPage";
import AdminPromosPage from "./pages/admin/AdminPromosPage";
import AdminReservationsPage from "./pages/admin/AdminReservationsPage";
import AdminInventoryPage from "./pages/admin/AdminInventoryPage";
import AdminSalesPage from "./pages/admin/AdminSalesPage";
import AdminReportsPage from "./pages/admin/AdminReportsPage";
import AdminLogsPage from "./pages/admin/AdminLogsPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminAccountPage from "./pages/admin/AdminAccountPage";
import SuperAdminPage from "./pages/admin/SuperAdminPage";
import AboutPage from "./pages/AboutPage";
import AdminCombosPage from "./pages/admin/AdminCombosPage";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <PasswordGate>
          <BirthdateGate>
            <Routes>
              {/* Public and customer pages */}
              <Route path="/" element={<HomePage />} />
              <Route path="/films/:id" element={<FilmPage />} />
              <Route path="/promos" element={<PromosPage />} />
              <Route
                path="/book/:showtimeId"
                element={
                  <ProtectedRoute roles={["customer"]}>
                    <BookingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute roles={["customer"]}>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route path="/my-bookings" element={<Navigate to="/profile?tab=bookings" replace />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route
                path="/complete-profile"
                element={
                  <ProtectedRoute roles={["customer"]}>
                    <CompleteProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/change-password"
                element={
                  <ProtectedRoute roles={["customer", "admin"]}>
                    <ForcePasswordPage />
                  </ProtectedRoute>
                }
              />

              {/* Cashier pages. Each station only opens its own pages. */}
              <Route
                path="/cashier"
                element={
                  <ProtectedRoute roles={["cashier"]} stations={["counter", "snack", "usher"]}>
                    <CashierHomePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cashier/tickets"
                element={
                  <ProtectedRoute roles={["cashier"]} stations={["counter"]}>
                    <CounterTicketsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cashier/concessions"
                element={
                  <ProtectedRoute roles={["cashier"]} stations={["snack"]}>
                    <ConcessionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cashier/history"
                element={
                  <ProtectedRoute roles={["cashier"]} stations={["counter", "snack"]}>
                    <CashierHistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cashier/checkin"
                element={
                  <ProtectedRoute roles={["cashier"]} stations={["usher"]}>
                    <CheckInPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin pages (a superadmin can open all of them too) */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={["admin"]}>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route path="films" element={<AdminFilmsPage />} />
                <Route path="halls" element={<AdminHallsPage />} />
                <Route path="showtimes" element={<AdminShowtimesPage />} />
                <Route path="promos" element={<AdminPromosPage />} />
                <Route path="reservations" element={<AdminReservationsPage />} />
                <Route path="inventory" element={<AdminInventoryPage />} />
                <Route path="combos" element={<AdminCombosPage />} />
                <Route path="sales" element={<AdminSalesPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
                <Route path="logs" element={<AdminLogsPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="account" element={<AdminAccountPage />} />

                {/* Superadmin only */}
                <Route
                  path="admins"
                  element={
                    <ProtectedRoute roles={["superadmin"]}>
                      <SuperAdminPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              <Route path="*" element={<p className="p-8">Page not found.</p>} />
            </Routes>
          </BirthdateGate>
        </PasswordGate>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;