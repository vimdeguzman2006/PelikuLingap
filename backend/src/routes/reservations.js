const express = require("express");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const makeReference = require("../utils/referenceCode");
const { sendBookingEmail } = require("../utils/notifications");
const { ageOn, isExpired, RATING_MIN_AGE } = require("../utils/validators");
const { money, findUsablePromo, applyPromo } = require("../utils/promoRules");
const { requireLogin, requireRole, requireStation } = require("../middleware/auth");

// Everything here needs a login
router.use(requireLogin);

// POST: Book seats (customer online with a saved payment method, or counter cashier)
router.post("/", requireRole("customer", "cashier"), requireStation("counter"), async (req, res) => {
  const {
    showtime_id, seat_ids, customer_name, payment_method_id, id_checked,
    promo_code, discount_kind
  } = req.body;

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

  const isCounter = req.user.role === "cashier";

  if (!isCounter && !Number.isInteger(Number(payment_method_id))) {
    return res.status(400).json({ message: "Choose a payment method." });
  }
  if (!isCounter && discount_kind) {
    return res.status(400).json({ message: "That discount is only given at the counter." });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // 1. Find the showtime, its price, and the film's rating
    const [showtimes] = await conn.query(
      `SELECT st.id, st.hall_id, st.price, st.show_date, st.promo_label, f.rating,
              (TIMESTAMP(st.show_date, st.show_time) > NOW()) AS upcoming
       FROM showtimes st
       JOIN films f ON f.id = st.film_id
       WHERE st.id = ?`,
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

    const minAge = RATING_MIN_AGE[showtime.rating] ?? 0;
    let paymentName = "Cash";
    let paymentLast4 = null;

    if (isCounter) {
      // Walk-ins have no birthdate on file, so the cashier checks their ID
      if (minAge >= 16 && id_checked !== true) {
        await conn.rollback();
        return res.status(400).json({
          message: "Confirm that you checked the customer's ID for this film."
        });
      }
      if (discount_kind && id_checked !== true) {
        await conn.rollback();
        return res.status(400).json({
          message: "Confirm that you checked the customer's ID for this discount."
        });
      }
    } else {
      // 2. Age rule, using the age on the SHOW date
      const [people] = await conn.query("SELECT birth_date FROM users WHERE id = ?", [req.user.id]);
      const birthDate = people[0].birth_date;

      if (!birthDate) {
        await conn.rollback();
        return res.status(403).json({
          message: "Add your birthdate in your profile before booking."
        });
      }
      if (ageOn(birthDate, showtime.show_date) < minAge) {
        await conn.rollback();
        return res.status(403).json({
          message: `${showtime.rating} films are for ages ${minAge} and up on the show date.`
        });
      }

        // 2b. One customer can only hold a limited number of tickets for one showtime
      const MAX_PER_SHOWTIME = 8;
      const [held] = await conn.query(
        `SELECT COUNT(rs.id) AS n
         FROM reservation_seats rs
         JOIN reservations r ON r.id = rs.reservation_id
         WHERE r.user_id = ? AND rs.showtime_id = ? AND r.status = 'Booked'`,
        [req.user.id, showtime.id]
      );
      if (held[0].n + seatIds.length > MAX_PER_SHOWTIME) {
        await conn.rollback();
        return res.status(400).json({
          message: `You can hold up to ${MAX_PER_SHOWTIME} tickets for one showtime. You already have ${held[0].n}.`
        });
      }

      // 3. The payment method must be this customer's, and not an expired card
      const [methods] = await conn.query(
        "SELECT provider, last4, expiry FROM payment_methods WHERE id = ? AND user_id = ?",
        [Number(payment_method_id), req.user.id]
      );
      if (methods.length === 0) {
        await conn.rollback();
        return res.status(400).json({ message: "Choose a payment method." });
      }
      if (isExpired(methods[0].expiry)) {
        await conn.rollback();
        return res.status(400).json({
          message: "That card has expired. Choose or add another payment method."
        });
      }
      paymentName = methods[0].provider;
      paymentLast4 = methods[0].last4;
    }

    // 4. Make sure every seat belongs to this showtime's hall
    const [validSeats] = await conn.query(
      "SELECT id FROM seats WHERE hall_id = ? AND id IN (?)",
      [showtime.hall_id, seatIds]
    );
    if (validSeats.length !== seatIds.length) {
      await conn.rollback();
      return res.status(400).json({ message: "Some seats are not in this cinema." });
    }

    // 5. Work out the price and any discount (always on the server)
    const subtotal = money(Number(showtime.price) * seatIds.length);
    let discount = 0;
    let promoId = null;
    let promoLabel = null;

    let found = null;
        if (isCounter && discount_kind) {
      if (showtime.promo_label) {
        await conn.rollback();
        return res.status(400).json({
          message: "Promo priced showtimes can't be combined with another discount."
        });
      }
      found = await findUsablePromo(conn, { kind: discount_kind });
    } else if (!isCounter && promo_code) {
      if (showtime.promo_label) {
        await conn.rollback();
        return res.status(400).json({
          message: "Promo codes can't be combined with promo priced showtimes."
        });
      }
      found = await findUsablePromo(conn, { code: promo_code, userId: req.user.id });
    }

    if (found) {
      if (found.error) {
        await conn.rollback();
        return res.status(400).json({ message: found.error });
      }
      const applied = applyPromo(found.promo, subtotal);
      discount = applied.discount;
      promoId = found.promo.id;
      promoLabel = applied.label;
    }

    const total = money(subtotal - discount);

    // 6. Create the reservation with its reference code
    const referenceCode = await makeReference(conn, "reservations", isCounter ? "CTR" : "TKT");

    const [result] = await conn.query(
      `INSERT INTO reservations
         (user_id, customer_name, showtime_id, channel, sold_by, total_amount,
          subtotal_amount, discount_amount, promo_id, promo_label,
          reference_code, payment_method, payment_last4)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        isCounter ? null : req.user.id,
        isCounter ? (customer_name || "Walk-in") : null,
        showtime.id,
        isCounter ? "Counter" : "Online",
        isCounter ? req.user.id : null,
        total,
        subtotal,
        discount,
        promoId,
        promoLabel,
        referenceCode,
        paymentName,
        paymentLast4
      ]
    );
    const reservationId = result.insertId;

    // 7. Save each seat (a taken seat makes this fail)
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
      `${referenceCode}, ${seatIds.length} seat(s), total ${total}` +
        (promoLabel ? `, promo ${promoLabel}` : "") +
        `, paid with ${paymentName}`
    );
    // The email is sent in the background, so the booking never waits for it
    if (!isCounter) {
      sendBookingEmail(reservationId).catch((error) =>
        console.error("Could not send the booking email:", error.message)
      );
    }
    res.status(201).json({
      message: "Seats booked successfully",
      id: reservationId,
      reference_code: referenceCode,
      subtotal_amount: subtotal,
      discount_amount: discount,
      promo_label: promoLabel,
      total_amount: total,
      payment_method: paymentName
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
         r.subtotal_amount, r.discount_amount, r.promo_label, r.checked_in_at,
         r.reference_code, r.payment_method, r.payment_last4,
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

// GET: All reservations (admin, counter cashier)
// Optional ?search= &channel= &status= &date=
router.get("/", requireRole("admin", "cashier"), requireStation("counter"), async (req, res) => {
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

// POST: Send my booking email again (customer, own booking, once a minute)
const lastResend = {};
router.post("/:id/resend-email", requireRole("customer"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await db.query("SELECT status, user_id FROM reservations WHERE id = ?", [id]);

    if (rows.length === 0 || rows[0].user_id !== req.user.id) {
      return res.status(404).json({ message: "Booking not found." });
    }
    if (rows[0].status !== "Booked") {
      return res.status(400).json({ message: "Only active bookings can be emailed." });
    }
    if (lastResend[id] && Date.now() - lastResend[id] < 60000) {
      return res.status(429).json({ message: "Please wait a minute before sending it again." });
    }

    lastResend[id] = Date.now();
    await sendBookingEmail(id);
    res.json({ message: "We sent your ticket again. Check your inbox and the spam folder." });
  } catch (error) {
    console.error("Error resending booking email:", error);
    res.status(500).json({ message: "Failed to send the email" });
  }
});

// PUT: Cancel a reservation (admin only, with a reason)
// Customers can't cancel. Bookings are non-refundable. Not possible once the screening has ended.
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
      `Reservation ${reservation.reference_code || "#" + reservation.id}. Reason: ${reason}`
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