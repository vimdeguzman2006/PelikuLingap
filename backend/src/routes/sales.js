const express = require("express");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { requireLogin, requireRole } = require("../middleware/auth");

router.use(requireLogin);

// POST: Record a counter sale (cashier only)
// Body: { items: [{ item_id: 1, quantity: 2 }, ...] }
router.post("/", requireRole("cashier"), async (req, res) => {
  const { items } = req.body;

  if (!Array.isArray(items) || items.length < 1) {
    return res.status(400).json({ message: "Add at least one item." });
  }
  for (const line of items) {
    if (
      !Number.isInteger(Number(line.item_id)) ||
      !Number.isInteger(Number(line.quantity)) ||
      Number(line.quantity) < 1 ||
      Number(line.quantity) > 100
    ) {
      return res.status(400).json({ message: "Invalid item or quantity." });
    }
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // Create the sale first, with a total of 0 for now
    const [saleResult] = await conn.query(
      "INSERT INTO sales (cashier_id, total_amount) VALUES (?, 0)",
      [req.user.id]
    );
    const saleId = saleResult.insertId;
    let total = 0;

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

    await conn.query("UPDATE sales SET total_amount = ? WHERE id = ?", [total, saleId]);

    await conn.commit();
    await logActivity(req.user.id, "COUNTER_SALE", `Sale #${saleId}, total ${total}`);
    res.status(201).json({ message: "Sale recorded", id: saleId, total_amount: total });
  } catch (error) {
    await conn.rollback();
    console.error("Error recording sale:", error);
    res.status(500).json({ message: "Failed to record sale" });
  } finally {
    conn.release();
  }
});

// GET: Sales history (admin, cashier). Optional ?date=
router.get("/", requireRole("admin", "cashier"), async (req, res) => {
  try {
    const { date } = req.query;
    let sql = `
      SELECT s.id, s.total_amount, s.status, s.created_at, u.full_name AS cashier_name,
             GROUP_CONCAT(CONCAT(i.name, ' x', si.quantity) SEPARATOR ', ') AS items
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

// PUT: Cancel a sale and return its items to stock (admin only, with a reason)
router.put("/:id/cancel", requireRole("admin"), async (req, res) => {
  const saleId = Number(req.params.id);
  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
  if (reason.length < 3 || reason.length > 200) {
    return res.status(400).json({ message: "Please enter a reason (3 to 200 characters)." });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // Only changes the sale if it is still Completed
    const [updated] = await conn.query(
      "UPDATE sales SET status = 'Cancelled' WHERE id = ? AND status = 'Completed'",
      [saleId]
    );
    if (updated.affectedRows === 0) {
      await conn.rollback();
      return res.status(400).json({ message: "Sale not found or already cancelled." });
    }

    // Put every item back into stock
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

    await conn.commit();
    await logActivity(
      req.user.id,
      "CANCEL_SALE",
      `Sale #${saleId}. Reason: ${reason}`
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