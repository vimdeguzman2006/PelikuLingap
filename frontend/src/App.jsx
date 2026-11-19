import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/AdminLayout";
import HomePage from "./pages/HomePage";
import FilmPage from "./pages/FilmPage";
import BookingPage from "./pages/BookingPage";
import MyBookingsPage from "./pages/MyBookingsPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import TermsPage from "./pages/TermsPage";
import CashierHomePage from "./pages/CashierHomePage";
import CounterTicketsPage from "./pages/CounterTicketsPage";
import ConcessionsPage from "./pages/ConcessionsPage";
import CashierHistoryPage from "./pages/CashierHistoryPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminFilmsPage from "./pages/admin/AdminFilmsPage";
import AdminHallsPage from "./pages/admin/AdminHallsPage";
import AdminShowtimesPage from "./pages/admin/AdminShowtimesPage";
import AdminReservationsPage from "./pages/admin/AdminReservationsPage";
import AdminInventoryPage from "./pages/admin/AdminInventoryPage";
import AdminSalesPage from "./pages/admin/AdminSalesPage";
import AdminReportsPage from "./pages/admin/AdminReportsPage";
import AdminLogsPage from "./pages/admin/AdminLogsPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/films/:id" element={<FilmPage />} />
          <Route
            path="/book/:showtimeId"
            element={
              <ProtectedRoute roles={["customer"]}>
                <BookingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute roles={["customer"]}>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/terms" element={<TermsPage />} />

          <Route
            path="/cashier"
            element={
              <ProtectedRoute roles={["cashier"]}>
                <CashierHomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cashier/tickets"
            element={
              <ProtectedRoute roles={["cashier"]}>
                <CounterTicketsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cashier/concessions"
            element={
              <ProtectedRoute roles={["cashier"]}>
                <ConcessionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cashier/history"
            element={
              <ProtectedRoute roles={["cashier"]}>
                <CashierHistoryPage />
              </ProtectedRoute>
            }
          />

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
            <Route path="reservations" element={<AdminReservationsPage />} />
            <Route path="inventory" element={<AdminInventoryPage />} />
            <Route path="sales" element={<AdminSalesPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="logs" element={<AdminLogsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
          </Route>

          <Route path="*" element={<p className="p-8">Page not found.</p>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;