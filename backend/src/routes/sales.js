
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { requireLogin, requireRole, requireStation } = require("../middleware/auth");
const makeReference = require("../utils/referenceCode");

router.use(requireLogin);

function money(value) {
  return Math.round(value * 100) / 100;
}

// Spreads a combo's price over its items in proportion to their regular prices.
// Returns one line per item, so stock and item reports stay correct.
function splitComboPrice(comboPrice, components, times) {
  const regularTotal = components.reduce(
    (sum, c) => sum + Number(c.unit_price) * c.quantity,
    0
  );
  const priceForAll = money(comboPrice * times);
  let used = 0;

  return components.map((c, index) => {
    const quantity = c.quantity * times;
    const isLast = index === components.length - 1;
    const share = (Number(c.unit_price) * c.quantity) / regularTotal;
    const lineTotal = isLast ? money(priceForAll - used) : money(priceForAll * share);
    used = money(used + lineTotal);

    return {
      item_id: c.item_id,
      name: c.name,
      quantity,
      unit_price: Math.round((lineTotal / quantity) * 10000) / 10000
    };
  });
}

// POST: Record a counter sale (snack bar cashier only)
// Body: { items: [{ item_id, quantity }], combos: [{ combo_id, quantity }] }
router.post("/", requireRole("cashier"), requireStation("snack"), async (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const combos = Array.isArray(req.body.combos) ? req.body.combos : [];

  // Limits for one sale
  const MAX_PER_ITEM = 10;
  const MAX_PER_COMBO = 5;
  const MAX_UNITS = 30;

  if (items.length + combos.length < 1) {
    return res.status(400).json({ message: "Add at least one item." });
  }
  for (const line of items) {
    if (
      !Number.isInteger(Number(line.item_id)) ||
      !Number.isInteger(Number(line.quantity)) ||
      Number(line.quantity) < 1
    ) {
      return res.status(400).json({ message: "Invalid item or quantity." });
    }
    if (Number(line.quantity) > MAX_PER_ITEM) {
      return res.status(400).json({
        message: `You can sell up to ${MAX_PER_ITEM} of one item per sale.`
      });
    }
  }
  for (const line of combos) {
    if (
      !Number.isInteger(Number(line.combo_id)) ||
      !Number.isInteger(Number(line.quantity)) ||
      Number(line.quantity) < 1
    ) {
      return res.status(400).json({ message: "Invalid combo or quantity." });
    }
    if (Number(line.quantity) > MAX_PER_COMBO) {
      return res.status(400).json({
        message: `You can sell up to ${MAX_PER_COMBO} of one combo per sale.`
      });
    }
  }
  const units =
    items.reduce((sum, line) => sum + Number(line.quantity), 0) +
    combos.reduce((sum, line) => sum + Number(line.quantity), 0);
  if (units > MAX_UNITS) {
    return res.status(400).json({
      message: `A single sale can have up to ${MAX_UNITS} items.`
    });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // Create the sale first, with a total of 0 for now
    const referenceCode = await makeReference(conn, "sales", "SNK");
    const [saleResult] = await conn.query(
      "INSERT INTO sales (cashier_id, total_amount, reference_code) VALUES (?, 0, ?)",
      [req.user.id, referenceCode]
    );
    const saleId = saleResult.insertId;
    let total = 0;

    // Single items
    for (const line of items) {
      const itemId = Number(line.item_id);
      const quantity = Number(line.quantity);

      const [rows] = await conn.query(
        "SELECT id, name, category, unit_price FROM inventory_items WHERE id = ?",
        [itemId]
      );
      const item = rows[0];

      if (!item) {
        await conn.rollback();
        return res.status(404).json({ message: "An item was not found." });
      }
      if (item.category === "Supply") {
        await conn.rollback();
        return res.status(400).json({ message: `${item.name} is a supply and is not for sale.` });
      }

      // Take the stock only if there is enough. If not, nothing changes.
      const [updated] = await conn.query(
        "UPDATE inventory_items SET stock = stock - ? WHERE id = ? AND stock >= ?",
        [quantity, itemId, quantity]
      );
      if (updated.affectedRows === 0) {
        await conn.rollback();
        return res.status(400).json({ message: `Not enough stock for ${item.name}.` });
      }

      // The price comes from the database, not from the request
      await conn.query(
        "INSERT INTO sale_items (sale_id, item_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
        [saleId, itemId, quantity, item.unit_price]
      );
      total += Number(item.unit_price) * quantity;
    }

    // Combos
    for (const line of combos) {
      const comboId = Number(line.combo_id);
      const times = Number(line.quantity);

      const [comboRows] = await conn.query(
        "SELECT id, name, price, is_active FROM combos WHERE id = ?",
        [comboId]
      );
      const combo = comboRows[0];
      if (!combo || !combo.is_active) {
        await conn.rollback();
        return res.status(400).json({ message: "A combo is no longer available." });
      }

      const [components] = await conn.query(
        `SELECT ci.item_id, ci.quantity, i.name, i.unit_price
         FROM combo_items ci
         JOIN inventory_items i ON i.id = ci.item_id
         WHERE ci.combo_id = ?`,
        [comboId]
      );
      if (components.length === 0) {
        await conn.rollback();
        return res.status(400).json({ message: `${combo.name} has no items.` });
      }

      for (const part of splitComboPrice(Number(combo.price), components, times)) {
        const [updated] = await conn.query(
          "UPDATE inventory_items SET stock = stock - ? WHERE id = ? AND stock >= ?",
          [part.quantity, part.item_id, part.quantity]
        );
        if (updated.affectedRows === 0) {
          await conn.rollback();
          return res.status(400).json({
            message: `Not enough stock for ${part.name} in ${combo.name}.`
          });
        }

        await conn.query(
          `INSERT INTO sale_items (sale_id, item_id, quantity, unit_price, combo_label)
           VALUES (?, ?, ?, ?, ?)`,
          [saleId, part.item_id, part.quantity, part.unit_price, combo.name]
        );
      }
      total += Number(combo.price) * times;
    }

    total = money(total);
    await conn.query("UPDATE sales SET total_amount = ? WHERE id = ?", [total, saleId]);

    await conn.commit();
    await logActivity(req.user.id, "COUNTER_SALE", `Sale ${referenceCode}, total ${total}`);
    res.status(201).json({
      message: "Sale recorded",
      id: saleId,
      reference_code: referenceCode,
      total_amount: total
    });
  } catch (error) {
    await conn.rollback();
    console.error("Error recording sale:", error);
    res.status(500).json({ message: "Failed to record sale" });
  } finally {
    conn.release();
  }
});

// GET: Sales history (admin, snack bar cashier). Optional ?date=
router.get("/", requireRole("admin", "cashier"), requireStation("snack"), async (req, res) => {
  try {
    const { date } = req.query;
    let sql = `
      SELECT s.id, s.reference_code, s.total_amount, s.status, s.created_at,
             (DATE(s.created_at) = CURDATE()) AS can_cancel,
             u.full_name AS cashier_name,
             GROUP_CONCAT(
               CONCAT(i.name, ' x', si.quantity,
                      IF(si.combo_label IS NULL, '', CONCAT(' (', si.combo_label, ')')))
               SEPARATOR ', ') AS items
      FROM sales s
      JOIN users u ON u.id = s.cashier_id
      JOIN sale_items si ON si.sale_id = s.id
      JOIN inventory_items i ON i.id = si.item_id
      WHERE 1 = 1
    `;
    const params = [];

    if (date) {
      sql += " AND DATE(s.created_at) = ?";
      params.push(date);
    }

    sql += " GROUP BY s.id ORDER BY s.created_at DESC";
    const [sales] = await db.query(sql, params);
    res.json(sales);
  } catch (error) {
    console.error("Error loading sales:", error);
    res.status(500).json({ message: "Failed to load sales" });
  }
});

// PUT: Cancel a sale and return its items to stock.
// Admin only, with a reason, and only for sales made today.
router.put("/:id/cancel", requireRole("admin"), async (req, res) => {
  const saleId = Number(req.params.id);
  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
  if (reason.length < 3 || reason.length > 200) {
    return res.status(400).json({ message: "Please enter a reason (3 to 200 characters)." });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // Older sales are locked
    const [dayRows] = await conn.query(
      "SELECT (DATE(created_at) = CURDATE()) AS is_today FROM sales WHERE id = ?",
      [saleId]
    );
    if (dayRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Sale not found." });
    }
    if (!dayRows[0].is_today) {
      await conn.rollback();
      return res.status(400).json({ message: "Only sales made today can be cancelled." });
    }

    // Only changes the sale if it is still Completed
    const [updated] = await conn.query(
      "UPDATE sales SET status = 'Cancelled' WHERE id = ? AND status = 'Completed'",
      [saleId]
    );
    if (updated.affectedRows === 0) {
      await conn.rollback();
      return res.status(400).json({ message: "This sale is already cancelled." });
    }

    // Put every item back into stock (combo items are lines too)
    const [lines] = await conn.query(
      "SELECT item_id, quantity FROM sale_items WHERE sale_id = ?",
      [saleId]
    );
    for (const line of lines) {
      await conn.query(
        "UPDATE inventory_items SET stock = stock + ? WHERE id = ?",
        [line.quantity, line.item_id]
      );
    }

    const [saleRows] = await conn.query("SELECT reference_code FROM sales WHERE id = ?", [saleId]);

    await conn.commit();
    await logActivity(
      req.user.id,
      "CANCEL_SALE",
      `Sale ${saleRows[0].reference_code || "#" + saleId}. Reason: ${reason}`
    );
    res.json({ message: "Sale cancelled and items returned to stock" });
  } catch (error) {
    await conn.rollback();
    console.error("Error cancelling sale:", error);
    res.status(500).json({ message: "Failed to cancel sale" });
  } finally {
    conn.release();
  }
});

module.exports = router;