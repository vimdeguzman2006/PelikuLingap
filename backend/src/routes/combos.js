const express = require("express");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { requireLogin, requireRole, requireStation } = require("../middleware/auth");

// Admins manage combos. Snack Bar cashiers can only see the active ones.
router.use(requireLogin, requireRole("admin", "cashier"), requireStation("snack"));

function money(value) {
  return Math.round(value * 100) / 100;
}

// Checks a combo's details. Returns { error } or { name, price, lines }.
async function readCombo(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const price = Number(body.price);
  const rawLines = Array.isArray(body.items) ? body.items : [];

  if (!name || name.length > 60) {
    return { error: "Enter a name for the combo (up to 60 characters)." };
  }
  if (!Number.isFinite(price) || price <= 0) {
    return { error: "Enter the combo price." };
  }
  if (rawLines.length < 2 || rawLines.length > 5) {
    return { error: "A combo needs 2 to 5 different items." };
  }

  const lines = [];
  const seen = new Set();
  for (const raw of rawLines) {
    const itemId = Number(raw.item_id);
    const quantity = Number(raw.quantity);
    if (!Number.isInteger(itemId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return { error: "Each item needs a quantity from 1 to 10." };
    }
    if (seen.has(itemId)) {
      return { error: "Each item can only be listed once." };
    }
    seen.add(itemId);
    lines.push({ item_id: itemId, quantity });
  }

  const [rows] = await db.query(
    "SELECT id, category, unit_price FROM inventory_items WHERE id IN (?)",
    [lines.map((l) => l.item_id)]
  );
  if (rows.length !== lines.length) {
    return { error: "One of the items was not found." };
  }
  if (rows.some((r) => r.category === "Supply")) {
    return { error: "Supplies can't be part of a combo." };
  }

  const regularTotal = money(
    lines.reduce(
      (sum, l) => sum + Number(rows.find((r) => r.id === l.item_id).unit_price) * l.quantity,
      0
    )
  );
  if (price >= regularTotal) {
    return {
      error: `A combo must cost less than buying the items separately (₱${regularTotal.toFixed(2)}).`
    };
  }

  return { name, price: money(price), lines };
}

async function nameTaken(name, excludeId = 0) {
  const [rows] = await db.query(
    "SELECT id FROM combos WHERE LOWER(name) = LOWER(?) AND id <> ? LIMIT 1",
    [name, excludeId]
  );
  return rows.length > 0;
}

// GET: Combos with what is in them, the regular price, and how many can be sold now
router.get("/", async (req, res) => {
  try {
    const onlyActive = req.user.role === "cashier" ? "WHERE c.is_active = 1" : "";

    const [combos] = await db.query(`
      SELECT c.id, c.name, c.price, c.is_active,
             (SELECT COALESCE(SUM(i.unit_price * ci.quantity), 0)
              FROM combo_items ci JOIN inventory_items i ON i.id = ci.item_id
              WHERE ci.combo_id = c.id) AS regular_price,
             (SELECT MIN(FLOOR(i.stock / ci.quantity))
              FROM combo_items ci JOIN inventory_items i ON i.id = ci.item_id
              WHERE ci.combo_id = c.id) AS available
      FROM combos c
      ${onlyActive}
      ORDER BY c.is_active DESC, c.name
    `);

    const [components] = await db.query(`
      SELECT ci.combo_id, ci.item_id, ci.quantity, i.name
      FROM combo_items ci JOIN inventory_items i ON i.id = ci.item_id
      ORDER BY i.name
    `);

    res.json(
      combos.map((c) => ({
        ...c,
        available: Number(c.available || 0),
        components: components.filter((x) => x.combo_id === c.id)
      }))
    );
  } catch (error) {
    console.error("Error loading combos:", error);
    res.status(500).json({ message: "Failed to load combos" });
  }
});

// POST: Create a combo (admin)
router.post("/", requireRole("admin"), async (req, res) => {
  try {
    const combo = await readCombo(req.body);
    if (combo.error) {
      return res.status(400).json({ message: combo.error });
    }
    if (await nameTaken(combo.name)) {
      return res.status(409).json({ message: "A combo with that name already exists." });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [result] = await conn.query("INSERT INTO combos (name, price) VALUES (?, ?)", [
        combo.name,
        combo.price
      ]);
      await conn.query("INSERT INTO combo_items (combo_id, item_id, quantity) VALUES ?", [
        combo.lines.map((l) => [result.insertId, l.item_id, l.quantity])
      ]);
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }

    await logActivity(req.user.id, "COMBO_CREATED", `${combo.name}, ₱${combo.price}`);
    res.status(201).json({ message: "Combo created." });
  } catch (error) {
    console.error("Error creating combo:", error);
    res.status(500).json({ message: "Failed to create the combo" });
  }
});

// PUT: Edit a combo (admin). Past sales are not affected.
router.put("/:id", requireRole("admin"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await db.query("SELECT id FROM combos WHERE id = ?", [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Combo not found." });
    }

    const combo = await readCombo(req.body);
    if (combo.error) {
      return res.status(400).json({ message: combo.error });
    }
    if (await nameTaken(combo.name, id)) {
      return res.status(409).json({ message: "A combo with that name already exists." });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query("UPDATE combos SET name = ?, price = ? WHERE id = ?", [
        combo.name,
        combo.price,
        id
      ]);
      await conn.query("DELETE FROM combo_items WHERE combo_id = ?", [id]);
      await conn.query("INSERT INTO combo_items (combo_id, item_id, quantity) VALUES ?", [
        combo.lines.map((l) => [id, l.item_id, l.quantity])
      ]);
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }

    await logActivity(req.user.id, "COMBO_UPDATED", `${combo.name}, ₱${combo.price}`);
    res.json({ message: "Combo updated." });
  } catch (error) {
    console.error("Error updating combo:", error);
    res.status(500).json({ message: "Failed to update the combo" });
  }
});

// PUT: Turn a combo on or off (admin)
router.put("/:id/active", requireRole("admin"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const active = req.body.is_active ? 1 : 0;

    const [rows] = await db.query("SELECT name FROM combos WHERE id = ?", [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Combo not found." });
    }

    await db.query("UPDATE combos SET is_active = ? WHERE id = ?", [active, id]);
    await logActivity(
      req.user.id,
      active ? "COMBO_ACTIVATED" : "COMBO_DEACTIVATED",
      rows[0].name
    );
    res.json({ message: active ? "Combo turned on." : "Combo turned off." });
  } catch (error) {
    console.error("Error changing combo:", error);
    res.status(500).json({ message: "Failed to change the combo" });
  }
});

module.exports = router;