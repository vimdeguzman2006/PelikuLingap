require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors({
  origin: "http://localhost:5173"
}));
app.use(express.json());

const filmRoutes = require("./routes/films");
const hallRoutes = require("./routes/halls");
const showtimeRoutes = require("./routes/showtimes");
const inventoryRoutes = require("./routes/inventory");
const authRoutes = require("./routes/auth");
const reservationRoutes = require("./routes/reservations");
const saleRoutes = require("./routes/sales");
const reportRoutes = require("./routes/reports");
const logRoutes = require("./routes/logs");
const userRoutes = require("./routes/users");
const profileRoutes = require("./routes/profile");
const paymentMethodRoutes = require("./routes/paymentMethods");
const passwordResetRoutes = require("./routes/passwordReset");
const adminRoutes = require("./routes/admins");
const promoRoutes = require("./routes/promos");
const checkinRoutes = require("./routes/checkin");
const comboRoutes = require("./routes/combos");

app.get("/api/health", (req, res) => {
  res.json({ message: "PelikuLingap API is running" });
});

app.use("/api/films", filmRoutes);
app.use("/api/halls", hallRoutes);
app.use("/api/showtimes", showtimeRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/sales", saleRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/logs", logRoutes);
app.use("/api/users", userRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/payment-methods", paymentMethodRoutes);
app.use("/api/password-reset", passwordResetRoutes);
app.use("/api/admins", adminRoutes);
app.use("/api/promos", promoRoutes);
app.use("/api/checkin", checkinRoutes);
app.use("/api/combos", comboRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});