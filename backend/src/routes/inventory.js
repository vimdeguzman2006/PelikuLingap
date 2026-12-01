const express = require("express");
const router = express.Router();
const db = require("../config/db");
const nextId = require("../utils/nextId");
const logActivity = require("../utils/logActivity");
const { LOW_STOCK, MODERATE_STOCK } = require("../utils/stockLevels");
const { requireLogin, requireRole, requireStation } = require("../middleware/auth");

// Admin and cashier can view. Only admin can change things (see below).
router.use(requireLogin, requireRole("admin", "cashier"), requireStation("snack"));

const CATEGORIES = ["Snack", "Drink", "Merchandise", "Supply"];

function isValidItem(body) {
  const { name, category, stock, unit_price } = body;
  return (
    typeof name === "string" &&
    name.trim() !== "" &&
    name.trim().length <= 150 &&
    CATEGORIES.includes(category) &&
    Number.isInteger(Number(stock)) && Number(stock) >= 0 &&
    Number.isFinite(Number(unit_price)) && Number(unit_price) >= 0 &&
    // Things we sell need a price. Supplies (tissue, alcohol) don't.
    (category === "Supply" || Number(unit_price) > 0)
  );
}

// Another item with the same name (ignoring capital letters)?
async function nameTaken(name, excludeId = 0) {
  const [rows] = await db.query(
    "SELECT id FROM inventory_items WHERE LOWER(name) = LOWER(?) AND id <> ? LIMIT 1",
    [name, excludeId]
  );
  return rows.length > 0;
}

// GET: Load items with their stock level (optional ?search= &category= &low_stock=1)
router.get("/", async (req, res) => {
  try {
    const { search, category, low_stock } = req.query;
    let sql = `
      SELECT *,
             (stock <= ?) AS is_low,
             CASE WHEN stock = 0 THEN 'Out'
                  WHEN stock <= ? THEN 'Low'
                  WHEN stock <= ? THEN 'Moderate'
                  ELSE 'Good' END AS stock_level
      FROM inventory_items
      WHERE 1 = 1
    `;
    const params = [LOW_STOCK, LOW_STOCK, MODERATE_STOCK];

    if (search) {
      sql += " AND name LIKE ?";
      params.push(`%${search}%`);
    }
    if (category) {
      sql += " AND category = ?";
      params.push(category);
    }
    if (low_stock === "1") {
      sql += " AND stock <= ?";
      params.push(LOW_STOCK);
    }

    sql += " ORDER BY category, name";
    const [items] = await db.query(sql, params);
    res.json(items);
  } catch (error) {
    console.error("Error loading inventory:", error);
    res.status(500).json({ message: "Failed to load inventory" });
  }
});

// Everything below this line is admin only
router.use(requireRole("admin"));

// POST: Add an item
router.post("/", async (req, res) => {
  try {
    if (!isValidItem(req.body)) {
      return res.status(400).json({ message: "Please enter valid item details." });
    }
    const { name, category, stock } = req.body;
    const price = category === "Supply" ? 0 : Number(req.body.unit_price);

    if (await nameTaken(name.trim())) {
      return res.status(409).json({ message: "An item with this name already exists." });
    }

    const id = await nextId("inventory_items");
    await db.query(
      `INSERT INTO inventory_items (id, name, category, stock, unit_price)
       VALUES (?, ?, ?, ?, ?)`,
      [id, name.trim(), category, Number(stock), price]
    );
    await logActivity(
      req.user.id,
      "ADD_ITEM",
      `Item #${id}: ${name.trim()} (${category}), stock ${Number(stock)}`
    );
    res.status(201).json({ message: "Item saved successfully", id });
  } catch (error) {
    console.error("Error saving item:", error);
    res.status(500).json({ message: "Failed to save item" });
  }
});

// PUT: Restock an item (adds to the current stock)
router.put("/:id/restock", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const quantity = Number(req.body.quantity);

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000) {
      return res.status(400).json({ message: "Enter a quantity from 1 to 10000." });
    }

    const [result] = await db.query(
      "UPDATE inventory_items SET stock = stock + ? WHERE id = ?",
      [quantity, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Item not found." });
    }

    const [rows] = await db.query(
      "SELECT name, stock FROM inventory_items WHERE id = ?",
      [id]
    );
    await logActivity(
      req.user.id,
      "RESTOCK_ITEM",
      `${rows[0].name}: added ${quantity}, stock is now ${rows[0].stock}`
    );
    res.json({
      message: `Added ${quantity} to ${rows[0].name}. Stock is now ${rows[0].stock}.`
    });
  } catch (error) {
    console.error("Error restocking item:", error);
    res.status(500).json({ message: "Failed to restock item" });
  }
});

// PUT: Update an item
router.put("/:id", async (req, res) => {
  try {
    if (!isValidItem(req.body)) {
      return res.status(400).json({ message: "Please enter valid item details." });
    }
    const id = Number(req.params.id);
    const { name, category, stock } = req.body;
    const price = category === "Supply" ? 0 : Number(req.body.unit_price);

    if (await nameTaken(name.trim(), id)) {
      return res.status(409).json({ message: "An item with this name already exists." });
    }

    const [result] = await db.query(
      `UPDATE inventory_items
       SET name = ?, category = ?, stock = ?, unit_price = ?
       WHERE id = ?`,
      [name.trim(), category, Number(stock), price, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Item not found." });
    }
    await logActivity(req.user.id, "EDIT_ITEM", `Item #${id}: ${name.trim()}`);
    res.json({ message: "Item updated successfully" });
  } catch (error) {
    console.error("Error updating item:", error);
    res.status(500).json({ message: "Failed to update item" });
  }
});

// DELETE: Remove an item
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await db.query("SELECT name FROM inventory_items WHERE id = ?", [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Item not found." });
    }

    await db.query("DELETE FROM inventory_items WHERE id = ?", [id]);
    await logActivity(req.user.id, "DELETE_ITEM", `Item #${id}: ${rows[0].name}`);
    res.json({ message: "Item deleted successfully" });
  } catch (error) {
    // An item that was already sold at the counter can't be deleted
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(400).json({
        message: "This item already has sales records, so it can't be deleted."
      });
    }
    console.error("Error deleting item:", error);
    res.status(500).json({ message: "Failed to delete item" });
  }
});

module.exports = router;