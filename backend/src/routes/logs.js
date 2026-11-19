const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { requireLogin, requireRole } = require("../middleware/auth");

router.use(requireLogin, requireRole("admin"));

// GET: Activity logs (optional ?search= &action= &date=)
router.get("/", async (req, res) => {
  try {
    const { search, action, date } = req.query;
    let sql = `
      SELECT l.id, l.action, l.details, l.created_at,
             u.full_name AS user_name, u.role
      FROM activity_logs l
      LEFT JOIN users u ON u.id = l.user_id
      WHERE 1 = 1
    `;
    const params = [];

    if (search) {
      sql += " AND (u.full_name LIKE ? OR l.details LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }
    if (action) {
      sql += " AND l.action = ?";
      params.push(action);
    }
    if (date) {
      sql += " AND DATE(l.created_at) = ?";
      params.push(date);
    }

    sql += " ORDER BY l.created_at DESC LIMIT 200";
    const [logs] = await db.query(sql, params);
    res.json(logs);
  } catch (error) {
    console.error("Error loading logs:", error);
    res.status(500).json({ message: "Failed to load logs" });
  }
});

module.exports = router;