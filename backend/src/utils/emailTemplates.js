const GOLD = "#d4af37";
const INK = "#0b0b0d";
const CARD = "#17171c";
const IVORY = "#f5ecd7";
const MUTED = "#a8a29e";
const LINE = "#2e2e36";

// Makes text safe to place inside HTML
function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function peso(value) {
  return (
    "\u20B1" +
    Number(value).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}

function formatDate(day) {
  return new Date(`${day}T00:00:00`).toLocaleDateString("en-PH", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });
}

function formatTime(time) {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

// One label and value row of a details table
function row(label, value, valueColor = IVORY) {
  return `<tr>
    <td style="padding:6px 0;color:${MUTED};font-size:14px;">${esc(label)}</td>
    <td style="padding:6px 0;text-align:right;color:${valueColor};font-size:14px;font-weight:bold;">${esc(value)}</td>
  </tr>`;
}

// The shared frame: gold header, dark card, small footer
function layout({ preheader, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:${INK};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${INK};">${esc(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${INK};">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;">
        <tr><td style="border-top:4px solid ${GOLD};padding:24px 0 16px;text-align:center;">
          <div style="font-family:Georgia,'Times New Roman',serif;font-size:30px;letter-spacing:2px;color:${GOLD};">PelikuLingap</div>
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:3px;color:${MUTED};text-transform:uppercase;margin-top:6px;">Your seat is waiting</div>
        </td></tr>
        <tr><td style="background:${CARD};border:1px solid ${LINE};border-radius:10px;padding:28px;font-family:Arial,Helvetica,sans-serif;color:${IVORY};font-size:15px;line-height:1.6;">
          ${bodyHtml}
        </td></tr>
        <tr><td style="padding:18px 8px;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:${MUTED};">
          This is an automatic message from PelikuLingap. Please do not reply to this email.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// The booking confirmation with the QR ticket. The QR image is attached as "cid:ticketqr".
function bookingEmail(b) {
  const discountRows =
    Number(b.discount_amount) > 0
      ? row("Subtotal", peso(b.subtotal_amount)) +
        row(b.promo_label || "Discount", "-" + peso(b.discount_amount), "#4ade80")
      : "";

  const payment = b.payment_method
    ? `${b.payment_method}${b.payment_last4 ? " ending " + b.payment_last4 : ""}`
    : "";

  const bodyHtml = `
    <h1 style="margin:0 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:24px;color:${IVORY};">Your booking is confirmed</h1>
    <p style="margin:0 0 20px;color:${MUTED};">Hi ${esc(b.full_name)}, your seats are reserved. Enjoy the show!</p>

    <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;color:${GOLD};margin-bottom:2px;">${esc(b.title)}</div>
    <div style="color:${MUTED};font-size:13px;margin-bottom:14px;">Rated ${esc(b.rating)}</div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${LINE};">
      ${row("Date", formatDate(b.show_date))}
      ${row("Time", formatTime(b.show_time))}
      ${row("Cinema hall", b.hall_name)}
      ${row("Seats", b.seats)}
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${LINE};margin-top:10px;">
      ${discountRows}
      ${row("Total paid", peso(b.total_amount), GOLD)}
      ${payment ? row("Payment", payment) : ""}
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;border:2px dashed ${GOLD};border-radius:10px;">
      <tr><td align="center" style="padding:22px;">
        <div style="font-size:11px;letter-spacing:3px;color:${MUTED};text-transform:uppercase;margin-bottom:12px;">Your ticket</div>
        <img src="cid:ticketqr" width="180" height="180" alt="Ticket QR code" style="background:#ffffff;padding:10px;border-radius:8px;display:block;margin:0 auto;" />
        <div style="margin-top:14px;font-family:'Courier New',monospace;font-size:20px;letter-spacing:2px;color:${GOLD};font-weight:bold;">${esc(b.reference_code)}</div>
      </td></tr>
    </table>

    <p style="margin:20px 0 0;font-size:13px;color:${MUTED};">
      Show this QR code to the usher at the cinema entrance. Check-in opens 1 hour
      before the show. Bookings are non-refundable. A valid ID may be checked for
      age-rated films.
    </p>`;

  const text =
    `Hi ${b.full_name},\n\nYour booking is confirmed.\n\n` +
    `${b.title} (${b.rating})\n${formatDate(b.show_date)} at ${formatTime(b.show_time)}\n` +
    `${b.hall_name}, seats ${b.seats}\nTotal paid: ${peso(b.total_amount)}\n\n` +
    `Ticket code: ${b.reference_code}\n\nShow this code to the usher. Check-in opens 1 hour before the show.`;

  return {
    subject: `Your PelikuLingap ticket: ${b.title}`,
    text,
    html: layout({ preheader: `Booking confirmed. Ticket code ${b.reference_code}`, bodyHtml })
  };
}

// The password reset code
function otpEmail({ name, code, minutes }) {
  const bodyHtml = `
    <h1 style="margin:0 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:24px;color:${IVORY};">Reset your password</h1>
    <p style="margin:0 0 20px;color:${MUTED};">Hi ${esc(name)}, use this code to choose a new password.</p>
    <div style="text-align:center;margin:24px 0;">
      <span style="display:inline-block;padding:16px 28px;border:2px solid ${GOLD};border-radius:10px;font-family:'Courier New',monospace;font-size:34px;letter-spacing:10px;color:${GOLD};font-weight:bold;">${esc(code)}</span>
    </div>
    <p style="margin:0;font-size:13px;color:${MUTED};">
      The code works for ${esc(minutes)} minutes. If you did not ask for this, you can
      ignore this email and your password will stay the same.
    </p>`;

  return {
    subject: "Your PelikuLingap password reset code",
    text:
      `Hi ${name},\n\nYour password reset code is: ${code}\n\n` +
      `It expires in ${minutes} minutes. If you didn't ask for this, you can ignore this email.\n\nPelikuLingap`,
    html: layout({ preheader: `Your reset code is ${code}`, bodyHtml })
  };
}

// A security alert after a password change
function passwordChangedEmail({ name }) {
  const bodyHtml = `
    <h1 style="margin:0 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:24px;color:${IVORY};">Your password was changed</h1>
    <p style="margin:0 0 16px;color:${MUTED};">Hi ${esc(name)}, the password on your PelikuLingap account was just changed.</p>
    <p style="margin:0;font-size:14px;">
      If this was you, there is nothing more to do. If it wasn't, use
      <strong style="color:${GOLD};">Forgot password</strong> on the login page right away,
      or contact the cinema.
    </p>`;

  return {
    subject: "Your PelikuLingap password was changed",
    text:
      `Hi ${name},\n\nThe password on your PelikuLingap account was just changed.\n\n` +
      `If this wasn't you, use Forgot password on the login page right away, or contact the cinema.`,
    html: layout({ preheader: "Your password was changed", bodyHtml })
  };
}

module.exports = { bookingEmail, otpEmail, passwordChangedEmail };