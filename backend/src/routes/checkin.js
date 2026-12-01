
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { RATING_MIN_AGE } = require("../utils/validators");
const { requireLogin, requireRole, requireStation } = require("../middleware/auth");

// Ushers check tickets in (admins can too)
router.use(requireLogin, requireRole("admin", "cashier"), requireStation("usher"));

// A ticket can be used from 1 hour before the show until it ends
const TICKET_SQL = `
  SELECT r.id, r.reference_code, r.status, r.channel, r.checked_in_at,
         COALESCE(u.full_name, r.customer_name) AS customer_name,
         f.title, f.rating, h.name AS hall_name, st.show_date, st.show_time,
         DATE_SUB(TIMESTAMP(st.show_date, st.show_time), INTERVAL 60 MINUTE) AS opens_at,
         (NOW() < DATE_SUB(TIMESTAMP(st.show_date, st.show_time), INTERVAL 60 MINUTE)) AS too_early,
         (NOW() >= DATE_ADD(TIMESTAMP(st.show_date, st.show_time),
                            INTERVAL f.duration_minutes MINUTE)) AS has_ended,
         (SELECT GROUP_CONCAT(CONCAT(se.row_label, se.seat_number)
                  ORDER BY se.row_label, se.seat_number SEPARATOR ', ')
          FROM reservation_seats rs
          JOIN seats se ON se.id = rs.seat_id
          WHERE rs.reservation_id = r.id) AS seats
  FROM reservations r
  JOIN showtimes st ON st.id = r.showtime_id
  JOIN films f ON f.id = st.film_id
  JOIN halls h ON h.id = st.hall_id
  LEFT JOIN users u ON u.id = r.user_id
  WHERE r.reference_code = ?
`;

// "2026-11-28 18:30:00" -> "6:30 PM"
function to12Hour(dateTime) {
  const [hourText, minuteText] = dateTime.split(" ")[1].split(":");
  const hour = Number(hourText);
  return `${hour % 12 || 12}:${minuteText} ${hour >= 12 ? "PM" : "AM"}`;
}

// Decides what to tell the usher
function judge(ticket) {
  if (ticket.status === "Cancelled") {
    return { verdict: "cancelled", message: "This ticket was cancelled." };
  }
  if (ticket.checked_in_at) {
    return {
      verdict: "used",
      message: `This ticket was already used at ${to12Hour(ticket.checked_in_at)}.`
    };
  }
  if (Number(ticket.has_ended)) {
    return { verdict: "ended", message: "This show has already ended." };
  }
  if (Number(ticket.too_early)) {
    return {
      verdict: "too_early",
      message: `Too early. Check-in opens at ${to12Hour(ticket.opens_at)}.`
    };
  }
  return { verdict: "valid", message: "Valid ticket." };
}

function readCode(body) {
  const code = String(body.code || "").trim().toUpperCase();
  return /^[A-Z0-9-]{8,30}$/.test(code) ? code : null;
}

// Writes a log entry when a ticket is turned away, so the admin can review it
async function logRejected(userId, code, reason) {
  await logActivity(userId, "CHECK_IN_REJECTED", `${code}: ${reason}`);
}

// POST: Look a ticket up without using it
router.post("/lookup", async (req, res) => {
  try {
    const code = readCode(req.body);
    if (!code) {
      return res.status(400).json({ message: "Enter or scan a ticket code." });
    }

    // The page sets refresh when it only reloads a ticket it just let in
    const quiet = req.body.refresh === true;

    const [rows] = await db.query(TICKET_SQL, [code]);
    if (rows.length === 0) {
      if (!quiet) await logRejected(req.user.id, code, "no ticket has this code");
      return res.json({ verdict: "not_found", message: "No ticket has that code." });
    }

    const ticket = rows[0];
    const result = judge(ticket);
    const minAge = RATING_MIN_AGE[ticket.rating] ?? 0;

    if (!quiet && ["used", "cancelled", "ended"].includes(result.verdict)) {
      await logRejected(req.user.id, ticket.reference_code, result.message);
    }

    res.json({
      ...result,
      id_note: minAge >= 16 ? `Rated ${ticket.rating}. Check the customer's ID.` : null,
      ticket: {
        reference_code: ticket.reference_code,
        customer_name: ticket.customer_name,
        title: ticket.title,
        rating: ticket.rating,
        hall_name: ticket.hall_name,
        show_date: ticket.show_date,
        show_time: ticket.show_time,
        seats: ticket.seats,
        channel: ticket.channel
      }
    });
  } catch (error) {
    console.error("Error looking up ticket:", error);
    res.status(500).json({ message: "Failed to look up the ticket" });
  }
});

// POST: Let the customer in. The ticket is marked used.
router.post("/admit", async (req, res) => {
  try {
    const code = readCode(req.body);
    if (!code) {
      return res.status(400).json({ message: "Enter or scan a ticket code." });
    }

    const [rows] = await db.query(TICKET_SQL, [code]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "No ticket has that code." });
    }

    const ticket = rows[0];
    const result = judge(ticket);
    if (result.verdict !== "valid") {
      return res.status(400).json({ message: result.message });
    }

    // Only one scan can win, even if two ushers scan at the same moment
    const [updated] = await db.query(
      `UPDATE reservations SET checked_in_at = NOW(), checked_in_by = ?
       WHERE id = ? AND checked_in_at IS NULL AND status = 'Booked'`,
      [req.user.id, ticket.id]
    );
    if (updated.affectedRows === 0) {
      return res.status(400).json({ message: "This ticket was just used." });
    }

    await logActivity(req.user.id, "CHECK_IN", `${ticket.reference_code} admitted`);
    res.json({ message: "Checked in. Enjoy the show!" });
  } catch (error) {
    console.error("Error checking in:", error);
    res.status(500).json({ message: "Failed to check the ticket in" });
  }
});

// GET: Today's numbers for the usher's home page
router.get("/summary", async (req, res) => {
  try {
    const [showtimes] = await db.query(
      `SELECT st.id, f.title, h.name AS hall_name, st.show_time,
              COUNT(r.id) AS bookings,
              COALESCE(SUM(r.checked_in_at IS NOT NULL), 0) AS checked_in
       FROM showtimes st
       JOIN films f ON f.id = st.film_id
       JOIN halls h ON h.id = st.hall_id
       LEFT JOIN reservations r ON r.showtime_id = st.id AND r.status = 'Booked'
       WHERE st.show_date = CURDATE()
       GROUP BY st.id
       ORDER BY st.show_time`
    );

    const total = showtimes.reduce((sum, s) => sum + Number(s.bookings), 0);
    const checkedIn = showtimes.reduce((sum, s) => sum + Number(s.checked_in), 0);

    res.json({ total, checked_in: checkedIn, showtimes });
  } catch (error) {
    console.error("Error loading check-in summary:", error);
    res.status(500).json({ message: "Failed to load today's numbers" });
  }
});

module.exports = router;