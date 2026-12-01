const qrcode = require("qrcode");
const db = require("../config/db");
const { sendMail } = require("./mailer");
const { bookingEmail, passwordChangedEmail } = require("./emailTemplates");

// Emails the booking confirmation with its QR ticket. Counter tickets have no account, so no email.
async function sendBookingEmail(reservationId) {
  const [rows] = await db.query(
    `SELECT r.reference_code, r.total_amount, r.subtotal_amount, r.discount_amount,
            r.promo_label, r.payment_method, r.payment_last4,
            u.full_name, u.email,
            f.title, f.rating, h.name AS hall_name, st.show_date, st.show_time,
            (SELECT GROUP_CONCAT(CONCAT(se.row_label, se.seat_number)
                     ORDER BY se.row_label, se.seat_number SEPARATOR ', ')
             FROM reservation_seats rs
             JOIN seats se ON se.id = rs.seat_id
             WHERE rs.reservation_id = r.id) AS seats
     FROM reservations r
     JOIN users u ON u.id = r.user_id
     JOIN showtimes st ON st.id = r.showtime_id
     JOIN films f ON f.id = st.film_id
     JOIN halls h ON h.id = st.hall_id
     WHERE r.id = ?`,
    [reservationId]
  );
  const booking = rows[0];
  if (!booking) return;

  // The QR holds only the reference code
  const qr = await qrcode.toBuffer(booking.reference_code, { width: 360, margin: 1 });

  await sendMail({
    to: booking.email,
    ...bookingEmail(booking),
    attachments: [{ filename: "ticket-qr.png", content: qr, cid: "ticketqr" }]
  });
}

// Emails a security alert after a customer's password changes
async function sendPasswordChangedEmail(userId) {
  const [rows] = await db.query("SELECT full_name, email FROM users WHERE id = ?", [userId]);
  if (rows.length === 0) return;

  await sendMail({
    to: rows[0].email,
    ...passwordChangedEmail({ name: rows[0].full_name })
  });
}

module.exports = { sendBookingEmail, sendPasswordChangedEmail };