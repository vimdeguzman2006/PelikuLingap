const express = require("express");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { findUsablePromo, applyPromo, money } = require("../utils/promoRules");
const { requireLogin, requireRole } = require("../middleware/auth");

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// GET: Everything the public Promos page shows (no login needed)
router.get("/public", async (req, res) => {
  try {
    const [promos] = await db.query(
      `SELECT id, name, kind, code, percent, description, valid_until
       FROM promos
       WHERE is_active = 1 AND (valid_until IS NULL OR valid_until >= CURDATE())
       ORDER BY percent DESC, name`
    );
    const [showtimes] = await db.query(
      `SELECT st.id, st.show_date, st.show_time, st.price, st.regular_price, st.promo_label,
              f.id AS film_id, f.title, f.poster_url, h.name AS hall_name
       FROM showtimes st
       JOIN films f ON f.id = st.film_id
       JOIN halls h ON h.id = st.hall_id
       WHERE st.promo_label IS NOT NULL AND TIMESTAMP(st.show_date, st.show_time) > NOW()
       ORDER BY st.show_date, st.show_time
       LIMIT 20`
    );
    res.json({
      codes: promos.filter((p) => p.kind === "code"),
      discounts: promos.filter((p) => p.kind !== "code"),
      showtimes
    });
  } catch (error) {
    console.error("Error loading promos:", error);
    res.status(500).json({ message: "Failed to load promos" });
  }
});

// POST: A customer checks what a promo code would save on their booking
router.post("/check", requireLogin, requireRole("customer"), async (req, res) => {
  try {
    const { showtime_id, seat_count, code } = req.body;
    const seats = Number(seat_count);

    if (!Number.isInteger(Number(showtime_id)) || !Number.isInteger(seats) || seats < 1 || seats > 4) {
      return res.status(400).json({ message: "Choose 1 to 4 seats first." });
    }

    const [showtimes] = await db.query(
      "SELECT price, promo_label FROM showtimes WHERE id = ?",
      [Number(showtime_id)]
    );
    if (showtimes.length === 0) {
      return res.status(404).json({ message: "Showtime not found." });
    }
    if (showtimes[0].promo_label) {
      return res.status(400).json({
        message: "Promo codes can't be combined with promo priced showtimes."
      });
    }

    const found = await findUsablePromo(db, { code, userId: req.user.id });
    if (found.error) {
      return res.status(400).json({ message: found.error });
    }

    const subtotal = money(Number(showtimes[0].price) * seats);
    const applied = applyPromo(found.promo, subtotal);
    res.json({
      subtotal_amount: subtotal,
      discount_amount: applied.discount,
      total_amount: applied.total,
      label: applied.label
    });
  } catch (error) {
    console.error("Error checking promo:", error);
    res.status(500).json({ message: "Failed to check the promo code" });
  }
});

// Everything below this line is admin only
router.use(requireLogin, requireRole("admin"));

// GET: All promos with how often they were used
router.get("/", async (req, res) => {
  try {
    const [promos] = await db.query(`
      SELECT p.*,
             (p.valid_until IS NOT NULL AND p.valid_until < CURDATE()) AS expired,
             (SELECT COUNT(*) FROM reservations r
              WHERE r.promo_id = p.id AND r.status = 'Booked') AS uses,
             (SELECT COALESCE(SUM(r.discount_amount), 0) FROM reservations r
              WHERE r.promo_id = p.id AND r.status = 'Booked') AS discount_given
      FROM promos p
      ORDER BY FIELD(p.kind, 'code', 'senior', 'pwd', 'student'), p.id DESC
    `);
    res.json(promos);
  } catch (error) {
    console.error("Error loading promos:", error);
    res.status(500).json({ message: "Failed to load promos" });
  }
});

// Checks the optional fields shared by creating and editing a code. Returns { error } or { values }.
function readCodeLimits(body) {
  const validUntil = body.valid_until ? String(body.valid_until) : null;
  if (validUntil && !DATE_PATTERN.test(validUntil)) {
    return { error: "Enter a valid end date." };
  }

  let maxUses = null;
  if (body.max_uses !== undefined && body.max_uses !== null && body.max_uses !== "") {
    maxUses = Number(body.max_uses);
    if (!Number.isInteger(maxUses) || maxUses < 1) {
      return { error: "The total use limit must be 1 or more." };
    }
  }

  const perUser = body.per_user_limit === undefined || body.per_user_limit === "" ? 1 : Number(body.per_user_limit);
  if (!Number.isInteger(perUser) || perUser < 1 || perUser > 10) {
    return { error: "Uses per customer must be from 1 to 10." };
  }

  return { values: { validUntil, maxUses, perUser } };
}

// POST: Create a promo code
router.post("/", async (req, res) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const code = typeof req.body.code === "string" ? req.body.code.trim().toUpperCase() : "";
    const percent = Number(req.body.percent);
    const description =
      typeof req.body.description === "string" ? req.body.description.trim().slice(0, 200) : "";

    if (!name || name.length > 80) {
      return res.status(400).json({ message: "Enter a name for the promo." });
    }
    if (!/^[A-Z0-9]{4,20}$/.test(code)) {
      return res.status(400).json({ message: "The code needs 4 to 20 letters or numbers." });
    }
    if (!Number.isFinite(percent) || percent < 1 || percent > 50) {
      return res.status(400).json({ message: "The discount must be from 1 to 50 percent." });
    }

    const limits = readCodeLimits(req.body);
    if (limits.error) {
      return res.status(400).json({ message: limits.error });
    }

    const [existing] = await db.query("SELECT id FROM promos WHERE code = ?", [code]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "That code already exists." });
    }

    await db.query(
      `INSERT INTO promos (name, kind, code, percent, description, valid_until, max_uses, per_user_limit)
       VALUES (?, 'code', ?, ?, ?, ?, ?, ?)`,
      [name, code, percent, description || null,
       limits.values.validUntil, limits.values.maxUses, limits.values.perUser]
    );

    await logActivity(req.user.id, "PROMO_CREATED", `${code}: ${name}, ${percent}% off`);
    res.status(201).json({ message: "Promo code created." });
  } catch (error) {
    console.error("Error creating promo:", error);
    res.status(500).json({ message: "Failed to create the promo" });
  }
});

// PUT: Edit a promo's percent, description, and (for codes) its limits
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await db.query("SELECT * FROM promos WHERE id = ?", [id]);
    const promo = rows[0];
    if (!promo) {
      return res.status(404).json({ message: "Promo not found." });
    }

    const percent = Number(req.body.percent);
    if (!Number.isFinite(percent) || percent < 1 || percent > 50) {
      return res.status(400).json({ message: "The discount must be from 1 to 50 percent." });
    }
    if ((promo.kind === "senior" || promo.kind === "pwd") && percent < 20) {
      return res.status(400).json({
        message: "The senior citizen and PWD discount can't go below 20 percent."
      });
    }
    const description =
      typeof req.body.description === "string" ? req.body.description.trim().slice(0, 200) : "";

    let validUntil = promo.valid_until;
    let maxUses = promo.max_uses;
    let perUser = promo.per_user_limit;

    if (promo.kind === "code") {
      const limits = readCodeLimits(req.body);
      if (limits.error) {
        return res.status(400).json({ message: limits.error });
      }
      validUntil = limits.values.validUntil;
      maxUses = limits.values.maxUses;
      perUser = limits.values.perUser;
    }

    await db.query(
      `UPDATE promos
       SET percent = ?, description = ?, valid_until = ?, max_uses = ?, per_user_limit = ?
       WHERE id = ?`,
      [percent, description || null, validUntil, maxUses, perUser, id]
    );

    await logActivity(req.user.id, "PROMO_UPDATED", `${promo.code || promo.name}: now ${percent}% off`);
    res.json({ message: "Promo updated." });
  } catch (error) {
    console.error("Error updating promo:", error);
    res.status(500).json({ message: "Failed to update the promo" });
  }
});

// PUT: Turn a promo on or off
router.put("/:id/active", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const active = req.body.is_active ? 1 : 0;

    const [rows] = await db.query("SELECT name, code FROM promos WHERE id = ?", [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Promo not found." });
    }

    await db.query("UPDATE promos SET is_active = ? WHERE id = ?", [active, id]);
    await logActivity(
      req.user.id,
      active ? "PROMO_ACTIVATED" : "PROMO_DEACTIVATED",
      rows[0].code || rows[0].name
    );
    res.json({ message: active ? "Promo turned on." : "Promo turned off." });
  } catch (error) {
    console.error("Error changing promo:", error);
    res.status(500).json({ message: "Failed to change the promo" });
  }
});

module.exports = router;