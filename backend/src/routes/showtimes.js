const express = require("express");
const router = express.Router();
const db = require("../config/db");
const nextId = require("../utils/nextId");
const logActivity = require("../utils/logActivity");
const { requireLogin, requireRole } = require("../middleware/auth");

// GET: Load showtimes with film, hall, seats taken, active bookings, and whether it ended
// Optional ?date= &film_id= &hall_id=
router.get("/", async (req, res) => {
  try {
    const { date, film_id, hall_id } = req.query;
    let sql = `
      SELECT st.id, st.film_id, st.hall_id, st.show_date, st.show_time, st.price,
             st.promo_label, st.regular_price,
             f.title, f.poster_url, f.duration_minutes, f.rating,
             h.name AS hall_name,
             (h.total_rows * h.seats_per_row) AS capacity,
             (SELECT COUNT(*) FROM reservation_seats rs
              WHERE rs.showtime_id = st.id) AS seats_taken,
             (SELECT COUNT(*) FROM reservations r
              WHERE r.showtime_id = st.id AND r.status = 'Booked') AS active_count,
             (DATE_ADD(TIMESTAMP(st.show_date, st.show_time),
                       INTERVAL f.duration_minutes MINUTE) <= NOW()) AS has_ended
      FROM showtimes st
      JOIN films f ON f.id = st.film_id
      JOIN halls h ON h.id = st.hall_id
      WHERE 1 = 1
    `;
    const params = [];

    if (date) {
      sql += " AND st.show_date = ?";
      params.push(date);
    }
    if (film_id) {
      sql += " AND st.film_id = ?";
      params.push(Number(film_id));
    }
    if (hall_id) {
      sql += " AND st.hall_id = ?";
      params.push(Number(hall_id));
    }

    sql += " ORDER BY st.show_date, st.show_time";
    const [showtimes] = await db.query(sql, params);
    res.json(showtimes);
  } catch (error) {
    console.error("Error loading showtimes:", error);
    res.status(500).json({ message: "Failed to load showtimes" });
  }
});

// GET: Seat map for one showtime
router.get("/:id/seats", async (req, res) => {
  try {
    const [seats] = await db.query(
      `SELECT se.id, se.row_label, se.seat_number,
              (rs.id IS NOT NULL) AS is_taken
       FROM showtimes st
       JOIN seats se ON se.hall_id = st.hall_id
       LEFT JOIN reservation_seats rs
         ON rs.seat_id = se.id AND rs.showtime_id = st.id
       WHERE st.id = ?
       ORDER BY se.row_label, se.seat_number`,
      [Number(req.params.id)]
    );
    res.json(seats);
  } catch (error) {
    console.error("Error loading seats:", error);
    res.status(500).json({ message: "Failed to load seats" });
  }
});

// GET: One showtime (for the booking page)
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT st.id, st.film_id, st.hall_id, st.show_date, st.show_time, st.price,
              st.promo_label, st.regular_price,
              f.title, f.rating, f.duration_minutes,
              h.name AS hall_name
       FROM showtimes st
       JOIN films f ON f.id = st.film_id
       JOIN halls h ON h.id = st.hall_id
       WHERE st.id = ?`,
      [Number(req.params.id)]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Showtime not found." });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error("Error loading showtime:", error);
    res.status(500).json({ message: "Failed to load showtime" });
  }
});

// Everything below this line is admin only
router.use(requireLogin, requireRole("admin"));

// Scheduling rules. Change these numbers if your prof wants other limits.
const GAP_MINUTES = 60;          // minimum break between screenings in one hall
const OPENING_TIME = "09:00:00"; // earliest start time
const CLOSING_HOURS = 25;        // hours after midnight of the show date (25 = 1:00 AM next day)

function isValidShowtime(body) {
  const { film_id, hall_id, show_date, show_time, price } = body;
  return (
    Number.isInteger(Number(film_id)) &&
    Number.isInteger(Number(hall_id)) &&
    /^\d{4}-\d{2}-\d{2}$/.test(String(show_date)) &&
    /^\d{2}:\d{2}(:\d{2})?$/.test(String(show_time)) &&
    Number.isFinite(Number(price)) &&
    Number(price) >= 0
  );
}

// Reads the optional promo fields. Both are needed together, and the regular price must be higher.
function readPromoFields(body, price) {
  const label = typeof body.promo_label === "string" ? body.promo_label.trim() : "";
  const hasRegular =
    body.regular_price !== undefined && body.regular_price !== null && body.regular_price !== "";

  if (!label && !hasRegular) return { label: null, regular: null };
  if (!label || !hasRegular) {
    return { error: "A promo showtime needs both a label and a regular price." };
  }
  if (label.length > 40) {
    return { error: "The promo label can be up to 40 characters." };
  }
  const regular = Number(body.regular_price);
  if (!Number.isFinite(regular) || regular <= price) {
    return { error: "The regular price must be higher than the ticket price." };
  }
  return { label, regular };
}

// "2026-11-20 21:07:00" -> "9:07 PM"
function to12Hour(dateTime) {
  const [hourText, minuteText] = dateTime.split(" ")[1].split(":");
  const hour = Number(hourText);
  return `${hour % 12 || 12}:${minuteText} ${hour >= 12 ? "PM" : "AM"}`;
}

// The time box sends "19:30", the database wants "19:30:00"
function withSeconds(time) {
  return time.length === 5 ? `${time}:00` : time;
}

async function loadFilm(filmId) {
  const [rows] = await db.query(
    "SELECT id, title, status, duration_minutes FROM films WHERE id = ?",
    [filmId]
  );
  return rows[0];
}

async function loadHall(hallId) {
  const [rows] = await db.query("SELECT id, name FROM halls WHERE id = ?", [hallId]);
  return rows[0];
}

// True if the showtime has an active (Booked) reservation
async function hasActiveBookings(showtimeId) {
  const [rows] = await db.query(
    "SELECT COUNT(*) AS n FROM reservations WHERE showtime_id = ? AND status = 'Booked'",
    [showtimeId]
  );
  return rows[0].n > 0;
}

// Checks every scheduling rule. Returns an error message, or null if the slot is fine.
// excludeId lets an edit ignore the showtime being edited.
async function checkSlot({ filmId, hallId, showDate, showTime, duration, excludeId = 0, checkPast }) {
  const startsAt = `${showDate} ${showTime}`;

  // 1. Not in the past, and inside operating hours
  const [timing] = await db.query(
    `SELECT TIMESTAMP(?) > NOW() AS is_future,
            TIME(?) >= TIME(?) AS after_opening,
            DATE_ADD(TIMESTAMP(?), INTERVAL ? MINUTE) AS ends_at,
            DATE_ADD(TIMESTAMP(?), INTERVAL ? MINUTE)
              <= DATE_ADD(DATE(?), INTERVAL ? HOUR) AS before_closing`,
    [startsAt, startsAt, OPENING_TIME, startsAt, duration, startsAt, duration, startsAt, CLOSING_HOURS]
  );
  const t = timing[0];

  if (checkPast && !t.is_future) {
    return "Showtimes can't be set in the past.";
  }
  if (!t.after_opening) {
    return `The first screening of the day can't start before ${to12Hour(`x ${OPENING_TIME}`)}.`;
  }
  if (!t.before_closing) {
    return `Screenings must end by 1:00 AM. This one would end at ${to12Hour(t.ends_at)}.`;
  }

  // 2. Exact same hall, date, and time
  const [same] = await db.query(
    `SELECT film_id FROM showtimes
     WHERE hall_id = ? AND show_date = ? AND show_time = ? AND id <> ?
     LIMIT 1`,
    [hallId, showDate, showTime, excludeId]
  );
  if (same.length > 0) {
    return same[0].film_id === filmId
      ? "Screening reservation for this film has already been made."
      : "This cinema hall has already been reserved for another film's screening.";
  }

  // 3. Overlap plus the gap, checked in both directions
  const [clashes] = await db.query(
    `SELECT f.title, h.name AS hall_name,
            TIMESTAMP(st.show_date, st.show_time) AS starts_at,
            DATE_ADD(TIMESTAMP(st.show_date, st.show_time),
                     INTERVAL f.duration_minutes MINUTE) AS ends_at,
            DATE_ADD(TIMESTAMP(st.show_date, st.show_time),
                     INTERVAL (f.duration_minutes + ?) MINUTE) AS free_at
     FROM showtimes st
     JOIN films f ON f.id = st.film_id
     JOIN halls h ON h.id = st.hall_id
     WHERE st.hall_id = ? AND st.id <> ?
       AND TIMESTAMP(st.show_date, st.show_time)
             < DATE_ADD(TIMESTAMP(?), INTERVAL (? + ?) MINUTE)
       AND DATE_ADD(TIMESTAMP(st.show_date, st.show_time),
                    INTERVAL (f.duration_minutes + ?) MINUTE) > TIMESTAMP(?)
     ORDER BY starts_at
     LIMIT 1`,
    [GAP_MINUTES, hallId, excludeId, startsAt, duration, GAP_MINUTES, GAP_MINUTES, startsAt]
  );

  if (clashes.length > 0) {
    const c = clashes[0];
    if (c.starts_at <= startsAt) {
      return `${c.hall_name} is occupied by ${c.title} until ${to12Hour(c.ends_at)}. The next screening can start at ${to12Hour(c.free_at)}.`;
    }
    return `${c.hall_name} has ${c.title} at ${to12Hour(c.starts_at)}. This screening must end at least ${GAP_MINUTES} minutes before it starts.`;
  }

  return null;
}

// POST: Add a showtime
router.post("/", async (req, res) => {
  try {
    if (!isValidShowtime(req.body)) {
      return res.status(400).json({ message: "Please enter valid showtime details." });
    }
    const filmId = Number(req.body.film_id);
    const hallId = Number(req.body.hall_id);
    const showDate = req.body.show_date;
    const showTime = withSeconds(req.body.show_time);
    const price = Number(req.body.price);

    const promoFields = readPromoFields(req.body, price);
    if (promoFields.error) {
      return res.status(400).json({ message: promoFields.error });
    }

    const film = await loadFilm(filmId);
    if (!film) {
      return res.status(404).json({ message: "Film not found." });
    }
    if (film.status !== "Now Showing") {
      return res.status(400).json({ message: "Only films that are Now Showing can be scheduled." });
    }
    const hall = await loadHall(hallId);
    if (!hall) {
      return res.status(404).json({ message: "Cinema hall not found." });
    }

    const problem = await checkSlot({
      filmId, hallId, showDate, showTime,
      duration: film.duration_minutes,
      checkPast: true
    });
    if (problem) {
      return res.status(409).json({ message: problem });
    }

    const id = await nextId("showtimes");
    await db.query(
      `INSERT INTO showtimes
         (id, film_id, hall_id, show_date, show_time, price, promo_label, regular_price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, filmId, hallId, showDate, showTime, price, promoFields.label, promoFields.regular]
    );

    await logActivity(
      req.user.id,
      "ADD_SHOWTIME",
      `Showtime #${id}: ${film.title} in ${hall.name} on ${showDate} at ${showTime.slice(0, 5)}, price ${price}` +
        (promoFields.label ? `, promo ${promoFields.label}` : "")
    );
    res.status(201).json({ message: "Showtime saved successfully", id });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This cinema hall already has a screening at that date and time."
      });
    }
    console.error("Error saving showtime:", error);
    res.status(500).json({ message: "Failed to save showtime" });
  }
});

// PUT: Update a showtime
router.put("/:id", async (req, res) => {
  try {
    if (!isValidShowtime(req.body)) {
      return res.status(400).json({ message: "Please enter valid showtime details." });
    }
    const id = Number(req.params.id);
    const filmId = Number(req.body.film_id);
    const hallId = Number(req.body.hall_id);
    const showDate = req.body.show_date;
    const showTime = withSeconds(req.body.show_time);
    const price = Number(req.body.price);

    const promoFields = readPromoFields(req.body, price);
    if (promoFields.error) {
      return res.status(400).json({ message: promoFields.error });
    }

    const [rows] = await db.query(
      `SELECT st.film_id, st.hall_id, st.show_date, st.show_time, st.price,
              st.promo_label, st.regular_price,
              f.title AS film_title, h.name AS hall_name,
              (DATE_ADD(TIMESTAMP(st.show_date, st.show_time),
                        INTERVAL f.duration_minutes MINUTE) <= NOW()) AS has_ended
       FROM showtimes st
       JOIN films f ON f.id = st.film_id
       JOIN halls h ON h.id = st.hall_id
       WHERE st.id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Showtime not found." });
    }
    const current = rows[0];

    // The lock: any active booking
    if (await hasActiveBookings(id)) {
      return res.status(400).json({
        message: "This showtime has active bookings or ticket sales, so it's locked and can't be edited."
      });
    }
    if (current.has_ended) {
      return res.status(400).json({
        message: "This showtime has already ended, so it can't be edited."
      });
    }

    const film = await loadFilm(filmId);
    if (!film) {
      return res.status(404).json({ message: "Film not found." });
    }
    if (filmId !== current.film_id && film.status !== "Now Showing") {
      return res.status(400).json({ message: "Only films that are Now Showing can be scheduled." });
    }
    const hall = await loadHall(hallId);
    if (!hall) {
      return res.status(404).json({ message: "Cinema hall not found." });
    }

    const slotChanged = showDate !== current.show_date || showTime !== current.show_time;
    const problem = await checkSlot({
      filmId, hallId, showDate, showTime,
      duration: film.duration_minutes,
      excludeId: id,
      checkPast: slotChanged
    });
    if (problem) {
      return res.status(409).json({ message: problem });
    }

    await db.query(
      `UPDATE showtimes
       SET film_id = ?, hall_id = ?, show_date = ?, show_time = ?, price = ?,
           promo_label = ?, regular_price = ?
       WHERE id = ?`,
      [filmId, hallId, showDate, showTime, price, promoFields.label, promoFields.regular, id]
    );

    // Log only what actually changed
    const changes = [];
    if (filmId !== current.film_id) changes.push(`film: ${current.film_title} to ${film.title}`);
    if (hallId !== current.hall_id) changes.push(`hall: ${current.hall_name} to ${hall.name}`);
    if (showDate !== current.show_date) changes.push(`date: ${current.show_date} to ${showDate}`);
    if (showTime !== current.show_time) {
      changes.push(`time: ${current.show_time.slice(0, 5)} to ${showTime.slice(0, 5)}`);
    }
    if (price !== Number(current.price)) changes.push(`price: ${Number(current.price)} to ${price}`);
    if (promoFields.label !== current.promo_label) {
      changes.push(`promo: ${current.promo_label || "none"} to ${promoFields.label || "none"}`);
    }
    const oldRegular = current.regular_price === null ? null : Number(current.regular_price);
    if (promoFields.regular !== oldRegular) {
      changes.push(`regular price: ${oldRegular ?? "none"} to ${promoFields.regular ?? "none"}`);
    }

    if (changes.length > 0) {
      await logActivity(
        req.user.id,
        "EDIT_SHOWTIME",
        `Showtime #${id} ${current.film_title}. ${changes.join(", ")}`
      );
    }

    res.json({ message: "Showtime updated successfully" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This cinema hall already has a screening at that date and time."
      });
    }
    console.error("Error updating showtime:", error);
    res.status(500).json({ message: "Failed to update showtime" });
  }
});

// DELETE: Remove a showtime (only when it has no active bookings)
// Its cancelled reservation records are removed with it.
router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT f.title, st.show_date, st.show_time
       FROM showtimes st
       JOIN films f ON f.id = st.film_id
       WHERE st.id = ?`,
      [id]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Showtime not found." });
    }

    const [active] = await conn.query(
      "SELECT COUNT(*) AS n FROM reservations WHERE showtime_id = ? AND status = 'Booked'",
      [id]
    );
    if (active[0].n > 0) {
      await conn.rollback();
      return res.status(400).json({
        message: "This showtime has active bookings, so it can't be deleted. Cancel the bookings first."
      });
    }

    // Only cancelled records are left at this point
    await conn.query("DELETE FROM reservations WHERE showtime_id = ?", [id]);
    await conn.query("DELETE FROM showtimes WHERE id = ?", [id]);

    await conn.commit();
    await logActivity(
      req.user.id,
      "DELETE_SHOWTIME",
      `Showtime #${id}: ${rows[0].title} on ${rows[0].show_date} at ${rows[0].show_time}`
    );
    res.json({ message: "Showtime deleted successfully" });
  } catch (error) {
    await conn.rollback();
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(400).json({
        message: "Someone just booked this showtime, so it can't be deleted."
      });
    }
    console.error("Error deleting showtime:", error);
    res.status(500).json({ message: "Failed to delete showtime" });
  } finally {
    conn.release();
  }
});

module.exports = router;