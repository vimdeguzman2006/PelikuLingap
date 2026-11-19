const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { requireLogin, requireRole } = require("../middleware/auth");
const { LOW_STOCK, MODERATE_STOCK } = require("../utils/stockLevels");

router.use(requireLogin, requireRole("admin"));

// Small helper: run a query and return only the first row
async function one(sql, params = []) {
  const [rows] = await db.query(sql, params);
  return rows[0];
}

// The last 7 days as "YYYY-MM-DD" text, oldest first
function lastSevenDays() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    days.push(`${d.getFullYear()}-${month}-${day}`);
  }
  return days;
}

// GET: Everything the dashboard needs in one request
router.get("/dashboard", async (req, res) => {
  try {
    // Cards
    const tickets = await one(
      `SELECT COALESCE(SUM(total_amount), 0) AS ticket_revenue,
              COUNT(*) AS reservations
       FROM reservations WHERE status = 'Booked'`
    );
    const seatsSold = await one("SELECT COUNT(*) AS tickets_sold FROM reservation_seats");
    const concessions = await one(
      "SELECT COALESCE(SUM(total_amount), 0) AS concession_revenue FROM sales WHERE status = 'Completed'"
    );
    const stock = await one(
      `SELECT SUM(stock <= ?) AS low_count,
              SUM(stock > ? AND stock <= ?) AS moderate_count
       FROM inventory_items`,
      [LOW_STOCK, LOW_STOCK, MODERATE_STOCK]
    );

    // Today's showtimes with their seats taken
    const [todayShowtimes] = await db.query(
      `SELECT st.id, f.title, h.name AS hall_name, st.show_time,
              (h.total_rows * h.seats_per_row) AS capacity,
              COUNT(rs.id) AS seats_taken
       FROM showtimes st
       JOIN films f ON f.id = st.film_id
       JOIN halls h ON h.id = st.hall_id
       LEFT JOIN reservation_seats rs ON rs.showtime_id = st.id
       WHERE st.show_date = CURDATE()
       GROUP BY st.id
       ORDER BY st.show_time`
    );
    const capacityToday = todayShowtimes.reduce((sum, s) => sum + Number(s.capacity), 0);
    const takenToday = todayShowtimes.reduce((sum, s) => sum + Number(s.seats_taken), 0);

    // Chart: top films by tickets sold
    const [topFilms] = await db.query(
      `SELECT f.title,
              COUNT(rs.id) AS tickets_sold,
              COALESCE(SUM(CASE WHEN rs.id IS NOT NULL THEN st.price ELSE 0 END), 0) AS revenue
       FROM films f
       JOIN showtimes st ON st.film_id = f.id
       LEFT JOIN reservation_seats rs ON rs.showtime_id = st.id
       GROUP BY f.id
       ORDER BY tickets_sold DESC, f.title
       LIMIT 5`
    );

    // Chart: sales for the last 7 days (tickets and snack bar)
    const [ticketDays] = await db.query(
      `SELECT DATE(created_at) AS day, SUM(total_amount) AS total
       FROM reservations
       WHERE status = 'Booked' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       GROUP BY DATE(created_at)`
    );
    const [concessionDays] = await db.query(
      `SELECT DATE(created_at) AS day, SUM(total_amount) AS total
       FROM sales
       WHERE status = 'Completed' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       GROUP BY DATE(created_at)`
    );
    const ticketByDay = {};
    ticketDays.forEach((d) => { ticketByDay[d.day] = Number(d.total); });
    const concessionByDay = {};
    concessionDays.forEach((d) => { concessionByDay[d.day] = Number(d.total); });

    // Every one of the 7 days appears, even with no sales (as 0)
    const salesByDay = lastSevenDays().map((day) => ({
      day,
      tickets: ticketByDay[day] || 0,
      concessions: concessionByDay[day] || 0
    }));

    // Table: recent bookings
    const [recentBookings] = await db.query(
      `SELECT r.id, COALESCE(u.full_name, r.customer_name) AS customer_name,
              f.title, r.channel, r.total_amount, r.created_at
       FROM reservations r
       JOIN showtimes st ON st.id = r.showtime_id
       JOIN films f ON f.id = st.film_id
       LEFT JOIN users u ON u.id = r.user_id
       WHERE r.status = 'Booked'
       ORDER BY r.created_at DESC
       LIMIT 5`
    );

    // Table: items that need restocking (Out, Low, Moderate)
    const [stockAlerts] = await db.query(
      `SELECT name, category, stock,
              CASE WHEN stock = 0 THEN 'Out'
                   WHEN stock <= ? THEN 'Low'
                   ELSE 'Moderate' END AS stock_level
       FROM inventory_items
       WHERE stock <= ?
       ORDER BY stock, name
       LIMIT 6`,
      [LOW_STOCK, MODERATE_STOCK]
    );

    res.json({
      cards: {
        ticket_revenue: Number(tickets.ticket_revenue),
        concession_revenue: Number(concessions.concession_revenue),
        tickets_sold: Number(seatsSold.tickets_sold),
        reservations: Number(tickets.reservations),
        low_stock_items: Number(stock.low_count || 0),
        moderate_stock_items: Number(stock.moderate_count || 0)
      },
      occupancy_today: {
        seats_taken: takenToday,
        capacity: capacityToday,
        percent: capacityToday > 0 ? Math.round((takenToday / capacityToday) * 100) : 0
      },
      today_showtimes: todayShowtimes,
      top_films: topFilms,
      sales_by_day: salesByDay,
      recent_bookings: recentBookings,
      stock_alerts: stockAlerts
    });
  } catch (error) {
    console.error("Error loading dashboard:", error);
    res.status(500).json({ message: "Failed to load dashboard" });
  }
});

// GET: Revenue per film (optional ?from= &to= by show date)
router.get("/films-revenue", async (req, res) => {
  try {
    const { from, to } = req.query;
    let dateSql = "";
    const params = [];

    if (from) {
      dateSql += " AND st.show_date >= ?";
      params.push(from);
    }
    if (to) {
      dateSql += " AND st.show_date <= ?";
      params.push(to);
    }

    const [rows] = await db.query(
      `SELECT f.id, f.title, f.genre,
              COUNT(DISTINCT st.id) AS showtimes,
              COUNT(rs.id) AS tickets_sold,
              COALESCE(SUM(CASE WHEN rs.id IS NOT NULL THEN st.price ELSE 0 END), 0) AS revenue
       FROM films f
       LEFT JOIN showtimes st ON st.film_id = f.id ${dateSql}
       LEFT JOIN reservation_seats rs ON rs.showtime_id = st.id
       GROUP BY f.id
       ORDER BY revenue DESC, f.title`,
      params
    );
    res.json(rows);
  } catch (error) {
    console.error("Error loading films report:", error);
    res.status(500).json({ message: "Failed to load report" });
  }
});

// GET: Seat occupancy per showtime (optional ?date=)
router.get("/occupancy", async (req, res) => {
  try {
    const { date } = req.query;
    let sql = `
      SELECT st.id, f.title, h.name AS hall_name, st.show_date, st.show_time,
             (h.total_rows * h.seats_per_row) AS capacity,
             COUNT(rs.id) AS seats_taken,
             ROUND(COUNT(rs.id) / (h.total_rows * h.seats_per_row) * 100, 1) AS occupancy_percent
      FROM showtimes st
      JOIN films f ON f.id = st.film_id
      JOIN halls h ON h.id = st.hall_id
      LEFT JOIN reservation_seats rs ON rs.showtime_id = st.id
      WHERE 1 = 1
    `;
    const params = [];

    if (date) {
      sql += " AND st.show_date = ?";
      params.push(date);
    }

    sql += " GROUP BY st.id ORDER BY st.show_date, st.show_time";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error("Error loading occupancy report:", error);
    res.status(500).json({ message: "Failed to load report" });
  }
});

// GET: Online vs counter sales, and each cashier's totals
router.get("/channels", async (req, res) => {
  try {
    const [channels] = await db.query(
      `SELECT r.channel,
              COUNT(*) AS reservations,
              SUM(r.total_amount) AS revenue,
              SUM((SELECT COUNT(*) FROM reservation_seats rs
                   WHERE rs.reservation_id = r.id)) AS tickets
       FROM reservations r
       WHERE r.status = 'Booked'
       GROUP BY r.channel`
    );

    const [cashiers] = await db.query(
      `SELECT u.full_name AS cashier_name,
              COUNT(DISTINCT r.id) AS ticket_orders,
              COALESCE(SUM(r.total_amount), 0) AS ticket_revenue,
              (SELECT COALESCE(SUM(s.total_amount), 0)
               FROM sales s
               WHERE s.cashier_id = u.id AND s.status = 'Completed') AS concession_revenue
       FROM users u
       LEFT JOIN reservations r ON r.sold_by = u.id AND r.status = 'Booked'
       WHERE u.role = 'cashier'
       GROUP BY u.id
       ORDER BY u.full_name`
    );

    res.json({ channels, cashiers });
  } catch (error) {
    console.error("Error loading channels report:", error);
    res.status(500).json({ message: "Failed to load report" });
  }
});

// GET: Concession sales per item (optional ?from= &to=)
router.get("/concessions", async (req, res) => {
  try {
    const { from, to } = req.query;
    let sql = `
      SELECT i.id, i.name, i.category, i.stock,
             SUM(si.quantity) AS units_sold,
             SUM(si.quantity * si.unit_price) AS revenue
      FROM inventory_items i
      JOIN sale_items si ON si.item_id = i.id
      JOIN sales s ON s.id = si.sale_id
      WHERE s.status = 'Completed'
    `;
    const params = [];

    if (from) {
      sql += " AND DATE(s.created_at) >= ?";
      params.push(from);
    }
    if (to) {
      sql += " AND DATE(s.created_at) <= ?";
      params.push(to);
    }

    sql += " GROUP BY i.id ORDER BY revenue DESC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error("Error loading concessions report:", error);
    res.status(500).json({ message: "Failed to load report" });
  }
});

module.exports = router;