
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { LOW_STOCK, MODERATE_STOCK } = require("../utils/stockLevels");
const { requireLogin, requireRole } = require("../middleware/auth");

router.use(requireLogin, requireRole("admin"));

// Small helper: run a query and return only the first row
async function one(sql, params = []) {
  const [rows] = await db.query(sql, params);
  return rows[0];
}

// Dashboard timeframes: rolling days back from today. null means all time.
const PERIODS = { "7": 7, "30": 30, "90": 90, "365": 365, all: null };

function pad(n) {
  return String(n).padStart(2, "0");
}
function dayText(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function monthKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
function monthsAgo(n) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - n);
  return d;
}

// Decides how the sales chart is grouped, and lists every group (even empty ones).
// bucketSql is how MySQL groups the rows. Each point has the key MySQL returns (sqlKey)
// and the key the page shows (key).
function chartPlan(period, firstMonth) {
  if (period === "7" || period === "30") {
    const days = Number(period);
    const points = [];
    for (let i = days - 1; i >= 0; i--) {
      const key = dayText(daysAgo(i));
      points.push({ sqlKey: key, key });
    }
    return { granularity: "day", bucketSql: "DATE_FORMAT(created_at, '%Y-%m-%d')", points };
  }

  if (period === "90") {
    // 13 windows of 7 days. Window 0 is the newest.
    const points = [];
    for (let i = 12; i >= 0; i--) {
      const startAgo = Math.min(i * 7 + 6, 89);
      points.push({ sqlKey: String(i), key: dayText(daysAgo(startAgo)) });
    }
    return {
      granularity: "week",
      bucketSql: "DATEDIFF(CURDATE(), DATE(created_at)) DIV 7",
      points
    };
  }

  // 365 days and all time: one point per month
  let cursor;
  if (period === "365") {
    cursor = monthsAgo(11);
  } else {
    const [fy, fm] = firstMonth.split("-").map(Number);
    cursor = new Date(fy, fm - 1, 1);
  }
  const current = monthKey(new Date());
  const keys = [];
  while (monthKey(cursor) <= current) {
    keys.push(monthKey(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  const points = keys.slice(-60).map((key) => ({ sqlKey: key, key }));
  return { granularity: "month", bucketSql: "DATE_FORMAT(created_at, '%Y-%m')", points };
}

// GET: Everything the dashboard needs in one request (optional ?period=7|30|90|365|all)
router.get("/dashboard", async (req, res) => {
  try {
    const period = Object.prototype.hasOwnProperty.call(PERIODS, req.query.period)
      ? req.query.period
      : "all";
    const days = PERIODS[period];

    // The extra condition for the chosen period. Today counts as day 1.
    const since = (column) =>
      days ? ` AND ${column} >= DATE_SUB(CURDATE(), INTERVAL ? DAY)` : "";
    const sinceParams = days ? [days - 1] : [];

    // Cards
    const tickets = await one(
      `SELECT COALESCE(SUM(total_amount), 0) AS ticket_revenue,
              COUNT(*) AS reservations
       FROM reservations
       WHERE status = 'Booked'${since("created_at")}`,
      sinceParams
    );
    const seatsSold = await one(
      `SELECT COUNT(rs.id) AS tickets_sold
       FROM reservation_seats rs
       JOIN reservations r ON r.id = rs.reservation_id
       WHERE r.status = 'Booked'${since("r.created_at")}`,
      sinceParams
    );
    const concessions = await one(
      `SELECT COALESCE(SUM(total_amount), 0) AS concession_revenue
       FROM sales
       WHERE status = 'Completed'${since("created_at")}`,
      sinceParams
    );

    // Stock levels are always live
    const stock = await one(
      `SELECT SUM(stock <= ?) AS low_count,
              SUM(stock > ? AND stock <= ?) AS moderate_count
       FROM inventory_items`,
      [LOW_STOCK, LOW_STOCK, MODERATE_STOCK]
    );

    // Today's showtimes are always live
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

    // Revenue by film, for the chosen period (by booking date)
    const [filmRows] = await db.query(
      `SELECT f.id, f.title, f.genre,
              COUNT(rs.id) AS tickets_sold,
              COALESCE(SUM(r.total_amount / rc.seat_count), 0) AS revenue
       FROM reservation_seats rs
       JOIN reservations r ON r.id = rs.reservation_id
       JOIN (SELECT reservation_id, COUNT(*) AS seat_count
             FROM reservation_seats GROUP BY reservation_id) rc ON rc.reservation_id = r.id
       JOIN showtimes st ON st.id = rs.showtime_id
       JOIN films f ON f.id = st.film_id
       WHERE r.status = 'Booked'${since("r.created_at")}
       GROUP BY f.id
       ORDER BY revenue DESC, f.title`,
      sinceParams
    );
    const revenueByFilm = filmRows.slice(0, 10);
    const topFilms = [...filmRows]
      .sort((a, b) => b.tickets_sold - a.tickets_sold || a.title.localeCompare(b.title))
      .slice(0, 5);

    // Sales chart, grouped to suit the period
    let firstMonth = monthKey(new Date());
    if (period === "all") {
      const first = await one(
        `SELECT DATE_FORMAT(LEAST(
                  COALESCE((SELECT MIN(created_at) FROM reservations WHERE status = 'Booked'), NOW()),
                  COALESCE((SELECT MIN(created_at) FROM sales WHERE status = 'Completed'), NOW())
                ), '%Y-%m') AS first_month`
      );
      firstMonth = first.first_month;
    }
    const plan = chartPlan(period, firstMonth);

    async function series(table, okStatus) {
      const [rows] = await db.query(
        `SELECT ${plan.bucketSql} AS bucket, SUM(total_amount) AS total
         FROM ${table}
         WHERE status = ?${since("created_at")}
         GROUP BY bucket`,
        [okStatus, ...sinceParams]
      );
      const byBucket = {};
      rows.forEach((row) => {
        byBucket[String(row.bucket)] = Number(row.total);
      });
      return byBucket;
    }
    const ticketSeries = await series("reservations", "Booked");
    const concessionSeries = await series("sales", "Completed");

    const points = plan.points.map((p) => ({
      key: p.key,
      tickets: ticketSeries[p.sqlKey] || 0,
      concessions: concessionSeries[p.sqlKey] || 0
    }));

    // Latest bookings are always live
    const [recentBookings] = await db.query(
      `SELECT r.id, r.reference_code, COALESCE(u.full_name, r.customer_name) AS customer_name,
              f.title, r.channel, r.total_amount, r.created_at
       FROM reservations r
       JOIN showtimes st ON st.id = r.showtime_id
       JOIN films f ON f.id = st.film_id
       LEFT JOIN users u ON u.id = r.user_id
       WHERE r.status = 'Booked'
       ORDER BY r.created_at DESC
       LIMIT 5`
    );

    // Items that need restocking are always live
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
      period,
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
      revenue_by_film: revenueByFilm,
      chart: { granularity: plan.granularity, points },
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
              COALESCE(SUM(CASE WHEN rs.id IS NOT NULL
                                THEN r.total_amount / rc.seat_count ELSE 0 END), 0) AS revenue
       FROM films f
       LEFT JOIN showtimes st ON st.film_id = f.id ${dateSql}
       LEFT JOIN reservation_seats rs ON rs.showtime_id = st.id
       LEFT JOIN reservations r ON r.id = rs.reservation_id
       LEFT JOIN (SELECT reservation_id, COUNT(*) AS seat_count
                  FROM reservation_seats GROUP BY reservation_id) rc ON rc.reservation_id = r.id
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

    // Cancelled snack sales don't count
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

// GET: Concession sales per item (optional ?from= &to=). Cancelled sales don't count.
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