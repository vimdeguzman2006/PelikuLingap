const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { requireLogin, requireRole } = require("../middleware/auth");

router.use(requireLogin, requireRole("admin"));

const ROLES = ["admin", "cashier", "customer"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// GET: Load users (optional ?search= &role=)
router.get("/", async (req, res) => {
  try {
    const { search, role } = req.query;
    // The password hash is never sent.
    // record_count is how many bookings and sales belong to the user.
    let sql = `
      SELECT u.id, u.full_name, u.email, u.role, u.created_at,
             (SELECT MAX(l.created_at) FROM activity_logs l
              WHERE l.user_id = u.id AND l.action = 'LOGIN') AS last_login,
             ((SELECT COUNT(*) FROM reservations r
               WHERE r.user_id = u.id OR r.sold_by = u.id)
              + (SELECT COUNT(*) FROM sales s WHERE s.cashier_id = u.id)) AS record_count
      FROM users u
      WHERE 1 = 1
    `;
    const params = [];

    if (search) {
      sql += " AND (u.full_name LIKE ? OR u.email LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }
    if (role) {
      sql += " AND u.role = ?";
      params.push(role);
    }

    sql += " ORDER BY u.role, u.full_name";
    const [users] = await db.query(sql, params);
    res.json(users);
  } catch (error) {
    console.error("Error loading users:", error);
    res.status(500).json({ message: "Failed to load users" });
  }
});

// POST: Create an account (admin picks the role)
router.post("/", async (req, res) => {
  try {
    const { full_name, email, password, role } = req.body;

    if (
      typeof full_name !== "string" || !full_name.trim() || full_name.trim().length > 100 ||
      typeof email !== "string" || !EMAIL_PATTERN.test(email.trim()) ||
      typeof password !== "string" || password.length < 6 ||
      !ROLES.includes(role)
    ) {
      return res.status(400).json({
        message: "Enter a name, a valid email, a password of at least 6 characters, and a role."
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [cleanEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "That email is already registered." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      `INSERT INTO users (full_name, email, password_hash, role, terms_accepted_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [full_name.trim(), cleanEmail, passwordHash, role]
    );

    await logActivity(
      req.user.id,
      "CREATE_USER",
      `${role}: ${full_name.trim()} (${cleanEmail})`
    );
    res.status(201).json({ message: "User created successfully", id: result.insertId });
  } catch (error) {
    console.error("Error creating user:", error);
    res.status(500).json({ message: "Failed to create user" });
  }
});

// PUT: Update name and role (password is optional)
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { full_name, role, password } = req.body;

    if (
      typeof full_name !== "string" || !full_name.trim() || full_name.trim().length > 100 ||
      !ROLES.includes(role)
    ) {
      return res.status(400).json({ message: "Enter a name and a valid role." });
    }
    if (id === req.user.id && role !== "admin") {
      return res.status(400).json({ message: "You can't remove your own admin access." });
    }
    if (password !== undefined && password !== "" && String(password).length < 6) {
      return res.status(400).json({ message: "A new password must be at least 6 characters." });
    }

    let result;
    if (password) {
      const passwordHash = await bcrypt.hash(password, 10);
      [result] = await db.query(
        "UPDATE users SET full_name = ?, role = ?, password_hash = ? WHERE id = ?",
        [full_name.trim(), role, passwordHash, id]
      );
    } else {
      [result] = await db.query(
        "UPDATE users SET full_name = ?, role = ? WHERE id = ?",
        [full_name.trim(), role, id]
      );
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    await logActivity(
      req.user.id,
      "UPDATE_USER",
      `User #${id} (${full_name.trim()}) set to ${role}${password ? ", password reset" : ""}`
    );
    res.json({ message: "User updated successfully" });
  } catch (error) {
    console.error("Error updating user:", error);
    res.status(500).json({ message: "Failed to update user" });
  }
});

// DELETE: Remove a user (only accounts with no bookings or sales)
// Their activity log entries stay, but are detached from the account.
router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (id === req.user.id) {
    return res.status(400).json({ message: "You can't delete your own account." });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query("SELECT full_name, email FROM users WHERE id = ?", [id]);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "User not found." });
    }

    // Keep the log rows, but they no longer point to this account
    await conn.query("UPDATE activity_logs SET user_id = NULL WHERE user_id = ?", [id]);
    await conn.query("DELETE FROM users WHERE id = ?", [id]);

    await conn.commit();
    await logActivity(
      req.user.id,
      "DELETE_USER",
      `User #${id}: ${rows[0].full_name} (${rows[0].email})`
    );
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    await conn.rollback();
    // A user with bookings or sales can't be deleted (the log change is undone too)
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(400).json({
        message: "This user already has bookings or sales, so they can't be deleted."
      });
    }
    console.error("Error deleting user:", error);
    res.status(500).json({ message: "Failed to delete user" });
  } finally {
    conn.release();
  }
});

module.exports = router;