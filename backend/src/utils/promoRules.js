// Rounds money to 2 decimals
function money(value) {
  return Math.round(value * 100) / 100;
}

// Looks up a promo and checks it can be used.
// For counter discounts pass { kind: "senior" | "pwd" | "student" }.
// For customer codes pass { code, userId }.
// Returns { promo } or { error }.
async function findUsablePromo(conn, { kind, code, userId }) {
  if (kind) {
    if (!["senior", "pwd", "student"].includes(kind)) {
      return { error: "That discount isn't available." };
    }
    const [rows] = await conn.query(
      "SELECT * FROM promos WHERE kind = ? AND is_active = 1",
      [kind]
    );
    if (rows.length === 0) return { error: "That discount isn't available right now." };
    return { promo: rows[0] };
  }

  const cleanCode = String(code || "").trim().toUpperCase();
  if (!cleanCode) return { error: "Enter a promo code." };

  const [rows] = await conn.query(
    `SELECT *, (valid_until IS NULL OR valid_until >= CURDATE()) AS in_date
     FROM promos WHERE kind = 'code' AND code = ? AND is_active = 1`,
    [cleanCode]
  );
  const promo = rows[0];
  if (!promo) return { error: "That promo code isn't valid." };
  if (!promo.in_date) return { error: "That promo code has expired." };

  // Cancelled bookings don't count, so their use is given back
  const [total] = await conn.query(
    "SELECT COUNT(*) AS n FROM reservations WHERE promo_id = ? AND status = 'Booked'",
    [promo.id]
  );
  if (promo.max_uses !== null && total[0].n >= promo.max_uses) {
    return { error: "That promo code has been fully used." };
  }

  const [mine] = await conn.query(
    "SELECT COUNT(*) AS n FROM reservations WHERE promo_id = ? AND user_id = ? AND status = 'Booked'",
    [promo.id, userId]
  );
  if (mine[0].n >= promo.per_user_limit) {
    return { error: "You already used this promo code." };
  }

  return { promo };
}

// Works out the discount, the total to pay, and the label saved with the booking
function applyPromo(promo, subtotal) {
  const percent = Number(promo.percent);
  const discount = money((subtotal * percent) / 100);
  const label =
    promo.kind === "code"
      ? `${promo.code} (${percent}% off)`
      : `${promo.name} ${percent}% off`;
  return { discount, total: money(subtotal - discount), label };
}

module.exports = { money, findUsablePromo, applyPromo };