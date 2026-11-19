const express = require("express");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { requireLogin, requireRole } = require("../middleware/auth");

// Everything here needs a login
router.use(requireLogin);

// POST: Book seats (customer online, or cashier at the counter)
router.post("/", requireRole("customer", "cashier"), async (req, res) => {
  const { showtime_id, seat_ids, customer_name } = req.body;

  // Maximum of 4 seats per booking, for customers and cashiers
  const MAX_SEATS = 4;

  if (
    !Number.isInteger(Number(showtime_id)) ||
    !Array.isArray(seat_ids) ||
    seat_ids.length < 1 ||
    seat_ids.length > MAX_SEATS
  ) {
    return res.status(400).json({ message: `Choose 1 to ${MAX_SEATS} seats.` });
  }

  const seatIds = seat_ids.map(Number);
  if (seatIds.some((id) => !Number.isInteger(id))) {
    return res.status(400).json({ message: "Invalid seats." });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // 1. Find the showtime and its price
    const [showtimes] = await conn.query(
      `SELECT id, hall_id, price,
              (TIMESTAMP(show_date, show_time) > NOW()) AS upcoming
       FROM showtimes WHERE id = ?`,
      [Number(showtime_id)]
    );
    if (showtimes.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Showtime not found." });
    }
    const showtime = showtimes[0];

    // No bookings once the show has started
    if (!showtime.upcoming) {
      await conn.rollback();
      return res.status(400).json({
        message: "This showtime has already started, so it can't be booked."
      });
    }

    // 2. Make sure every seat belongs to this showtime's hall
    const [validSeats] = await conn.query(
      "SELECT id FROM seats WHERE hall_id = ? AND id IN (?)",
      [showtime.hall_id, seatIds]
    );
    if (validSeats.length !== seatIds.length) {
      await conn.rollback();
      return res.status(400).json({ message: "Some seats are not in this cinema." });
    }

    // 3. Create the reservation
    const isCounter = req.user.role === "cashier";
    const total = Number(showtime.price) * seatIds.length;

    const [result] = await conn.query(
      `INSERT INTO reservations
         (user_id, customer_name, showtime_id, channel, sold_by, total_amount)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        isCounter ? null : req.user.id,
        isCounter ? (customer_name || "Walk-in") : null,
        showtime.id,
        isCounter ? "Counter" : "Online",
        isCounter ? req.user.id : null,
        total
      ]
    );
    const reservationId = result.insertId;

    // 4. Save each seat (a taken seat makes this fail)
    for (const seatId of seatIds) {
      await conn.query(
        "INSERT INTO reservation_seats (reservation_id, showtime_id, seat_id) VALUES (?, ?, ?)",
        [reservationId, showtime.id, seatId]
      );
    }

    await conn.commit();
    await logActivity(
      req.user.id,
      "BOOK_TICKETS",
      `Reservation #${reservationId}, ${seatIds.length} seat(s), total ${total}`
    );
    res.status(201).json({
      message: "Seats booked successfully",
      id: reservationId,
      total_amount: total
    });
  } catch (error) {
    await conn.rollback();
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "One of those seats was just taken. Please pick other seats."
      });
    }
    console.error("Error booking seats:", error);
    res.status(500).json({ message: "Failed to book seats" });
  } finally {
    conn.release();
  }
});

// Shared query for listing reservations
const LIST_SQL = `
  SELECT r.id, r.showtime_id, r.channel, r.total_amount, r.status, r.created_at,
        (DATE_ADD(TIMESTAMP(st.show_date, st.show_time),
            INTERVAL f.duration_minutes MINUTE) > NOW()) AS can_cancel,
         COALESCE(u.full_name, r.customer_name) AS customer_name,
         cashier.full_name AS sold_by_name,
         f.title, h.name AS hall_name, st.show_date, st.show_time,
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
  LEFT JOIN users cashier ON cashier.id = r.sold_by
`;

// GET: My own reservations (customer)
router.get("/mine", async (req, res) => {
  try {
    const [reservations] = await db.query(
      LIST_SQL + " WHERE r.user_id = ? ORDER BY r.created_at DESC",
      [req.user.id]
    );
    res.json(reservations);
  } catch (error) {
    console.error("Error loading reservations:", error);
    res.status(500).json({ message: "Failed to load reservations" });
  }
});

// GET: All reservations (admin, cashier)
// Optional ?search= &channel= &status= &date=
router.get("/", requireRole("admin", "cashier"), async (req, res) => {
  try {
    const { search, channel, status, date } = req.query;
    let sql = LIST_SQL + " WHERE 1 = 1";
    const params = [];

    if (search) {
      sql += " AND (COALESCE(u.full_name, r.customer_name) LIKE ? OR f.title LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }
    if (channel) {
      sql += " AND r.channel = ?";
      params.push(channel);
    }
    if (status) {
      sql += " AND r.status = ?";
      params.push(status);
    }
    if (date) {
      sql += " AND st.show_date = ?";
      params.push(date);
    }

    sql += " ORDER BY r.created_at DESC";
    const [reservations] = await db.query(sql, params);
    res.json(reservations);
  } catch (error) {
    console.error("Error loading reservations:", error);
    res.status(500).json({ message: "Failed to load reservations" });
  }
});

// PUT: Cancel a reservation (admin only, with a reason)
// Customers can't cancel. Bookings are non-refundable.
router.put("/:id/cancel", requireRole("admin"), async (req, res) => {
  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
  if (reason.length < 3 || reason.length > 200) {
    return res.status(400).json({ message: "Please enter a reason (3 to 200 characters)." });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query("SELECT * FROM reservations WHERE id = ?", [
      Number(req.params.id)
    ]);
    const reservation = rows[0];

    if (!reservation) {
      await conn.rollback();
      return res.status(404).json({ message: "Reservation not found." });
    }
    if (reservation.status === "Cancelled") {
      await conn.rollback();
      return res.status(400).json({ message: "This reservation is already cancelled." });
    }

        // Staff can't cancel once the screening has ended
    const [timing] = await conn.query(
      `SELECT (DATE_ADD(TIMESTAMP(st.show_date, st.show_time),
                        INTERVAL f.duration_minutes MINUTE) <= NOW()) AS has_ended
       FROM showtimes st
       JOIN films f ON f.id = st.film_id
       WHERE st.id = ?`,
      [reservation.showtime_id]
    );
    if (timing[0] && timing[0].has_ended) {
      await conn.rollback();
      return res.status(400).json({
        message: "This screening has already ended, so the reservation can't be cancelled."
      });
    }

    await conn.query("UPDATE reservations SET status = 'Cancelled' WHERE id = ?", [
      reservation.id
    ]);
    // Deleting the seat rows frees the seats for other people
    await conn.query("DELETE FROM reservation_seats WHERE reservation_id = ?", [
      reservation.id
    ]);

    await conn.commit();
    await logActivity(
      req.user.id,
      "CANCEL_RESERVATION",
      `Reservation #${reservation.id}. Reason: ${reason}`
    );
    res.json({ message: "Reservation cancelled" });
  } catch (error) {
    await conn.rollback();
    console.error("Error cancelling reservation:", error);
    res.status(500).json({ message: "Failed to cancel reservation" });
  } finally {
    conn.release();
  }
});

module.exports = router;