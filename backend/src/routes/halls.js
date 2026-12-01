const express = require("express");
const router = express.Router();
const db = require("../config/db");
const nextId = require("../utils/nextId");
const logActivity = require("../utils/logActivity");
const { requireLogin, requireRole } = require("../middleware/auth");

router.use(requireLogin, requireRole("admin"));

// GET: Load halls with their seat count
router.get("/", async (req, res) => {
  try {
    const [halls] = await db.query(
      `SELECT h.*, COUNT(s.id) AS seat_count
       FROM halls h
       LEFT JOIN seats s ON s.hall_id = h.id
       GROUP BY h.id
       ORDER BY h.id`
    );
    res.json(halls);
  } catch (error) {
    console.error("Error loading halls:", error);
    res.status(500).json({ message: "Failed to load halls" });
  }
});

// POST: Add a hall (named "Cinema X" automatically) and create its seats
router.post("/", async (req, res) => {
  const rows = Number(req.body.total_rows);
  const perRow = Number(req.body.seats_per_row);

  if (
    !Number.isInteger(rows) || rows < 1 || rows > 20 ||
    !Number.isInteger(perRow) || perRow < 1 || perRow > 20
  ) {
    return res.status(400).json({
      message: "Enter 1 to 20 rows and 1 to 20 seats per row."
    });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const hallId = await nextId("halls");
    const hallName = `Cinema ${hallId}`;

    await conn.query(
      "INSERT INTO halls (id, name, total_rows, seats_per_row) VALUES (?, ?, ?, ?)",
      [hallId, hallName, rows, perRow]
    );

    // Row 0 = A, row 1 = B, and so on. All seats are saved in one go.
    const seatValues = [];
    for (let r = 0; r < rows; r++) {
      const rowLabel = String.fromCharCode(65 + r);
      for (let n = 1; n <= perRow; n++) {
        seatValues.push([hallId, rowLabel, n]);
      }
    }
    await conn.query(
      "INSERT INTO seats (hall_id, row_label, seat_number) VALUES ?",
      [seatValues]
    );

    await conn.commit();
    await logActivity(
      req.user.id,
      "ADD_HALL",
      `${hallName}: ${rows} rows x ${perRow} seats (${rows * perRow} seats)`
    );
    res.status(201).json({ message: "Cinema hall saved successfully", id: hallId });
  } catch (error) {
    await conn.rollback();
    console.error("Error saving hall:", error);
    res.status(500).json({ message: "Failed to save hall" });
  } finally {
    conn.release();
  }
});

// DELETE: Remove a hall (its seats are deleted too)
router.delete("/:id", async (req, res) => {
  try {
    const hallId = Number(req.params.id);

    const [rows] = await db.query("SELECT name FROM halls WHERE id = ?", [hallId]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Hall not found." });
    }

    await db.query("DELETE FROM halls WHERE id = ?", [hallId]);

    await logActivity(req.user.id, "DELETE_HALL", `${rows[0].name} (hall #${hallId})`);
    res.json({ message: "Cinema hall deleted successfully" });
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(400).json({
        message: "This cinema hall has showtimes. Delete its showtimes first."
      });
    }
    console.error("Error deleting hall:", error);
    res.status(500).json({ message: "Failed to delete hall" });
  }
});

module.exports = router;