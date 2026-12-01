const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { checkPassword } = require("../utils/validators");
const { requireLogin, requireRole } = require("../middleware/auth");

// Superadmin only. A regular admin gets a 403 here.
router.use(requireLogin, requireRole("superadmin"));

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Loads an account, but only if it is an admin. The superadmin can't be managed here.
async function loadAdmin(id) {
  const [rows] = await db.query(
    "SELECT id, full_name, email, status FROM users WHERE id = ? AND role = 'admin'",
    [id]
  );
  return rows[0] || null;
}

// GET: All admins, with their last login and how many actions they have done
router.get("/", async (req, res) => {
  try {
    const [admins] = await db.query(`
      SELECT u.id, u.full_name, u.email, u.status, u.created_at,
             (SELECT MAX(l.created_at) FROM activity_logs l
              WHERE l.user_id = u.id AND l.action = 'LOGIN') AS last_login,
             (SELECT COUNT(*) FROM activity_logs l
              WHERE l.user_id = u.id AND l.action <> 'LOGIN') AS action_count
      FROM users u
      WHERE u.role = 'admin'
      ORDER BY u.full_name
    `);
    res.json(admins);
  } catch (error) {
    console.error("Error loading admins:", error);
    res.status(500).json({ message: "Failed to load admins" });
  }
});

// POST: Add an admin. They must choose their own password at first login.
router.post("/", async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    if (typeof full_name !== "string" || !full_name.trim() || full_name.trim().length > 100) {
      return res.status(400).json({ message: "Enter the admin's full name." });
    }
    if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
      return res.status(400).json({ message: "Enter a valid email." });
    }
    const problem = checkPassword(password);
    if (problem) {
      return res.status(400).json({ message: problem });
    }

    const cleanEmail = email.trim().toLowerCase();
    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [cleanEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "That email already has an account." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await db.query(
      `INSERT INTO users (full_name, email, password_hash, role, must_change_password, terms_accepted_at)
       VALUES (?, ?, ?, 'admin', 1, NOW())`,
      [full_name.trim(), cleanEmail, passwordHash]
    );

    await logActivity(req.user.id, "ADMIN_CREATED", `${full_name.trim()} (${cleanEmail})`);
    res.status(201).json({ message: "Admin created", full_name: full_name.trim(), email: cleanEmail });
  } catch (error) {
    console.error("Error creating admin:", error);
    res.status(500).json({ message: "Failed to create the admin" });
  }
});

// PUT: Reset an admin's password. They must choose their own at next login.
router.put("/:id/password", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const problem = checkPassword(req.body.new_password);
    if (problem) {
      return res.status(400).json({ message: problem });
    }

    const admin = await loadAdmin(id);
    if (!admin) {
      return res.status(403).json({ message: "Only admin accounts can be managed here." });
    }

    const passwordHash = await bcrypt.hash(req.body.new_password, 10);
    await db.query(
      "UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?",
      [passwordHash, id]
    );

    await logActivity(req.user.id, "ADMIN_PASSWORD_RESET", `${admin.full_name} (${admin.email})`);
    res.json({ message: `${admin.full_name}'s password was reset. They must choose a new one at next login.` });
  } catch (error) {
    console.error("Error resetting admin password:", error);
    res.status(500).json({ message: "Failed to reset the password" });
  }
});

// PUT: Deactivate or reactivate an admin
router.put("/:id/status", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (status !== "active" && status !== "deactivated") {
      return res.status(400).json({ message: "Invalid status." });
    }

    const admin = await loadAdmin(id);
    if (!admin) {
      return res.status(403).json({ message: "Only admin accounts can be managed here." });
    }

    await db.query("UPDATE users SET status = ? WHERE id = ?", [status, id]);

    await logActivity(
      req.user.id,
      status === "deactivated" ? "ADMIN_DEACTIVATED" : "ADMIN_REACTIVATED",
      `${admin.full_name} (${admin.email})`
    );
    res.json({
      message:
        status === "deactivated"
          ? `${admin.full_name} was deactivated and can no longer log in.`
          : `${admin.full_name} was reactivated.`
    });
  } catch (error) {
    console.error("Error changing admin status:", error);
    res.status(500).json({ message: "Failed to change the status" });
  }
});

// DELETE: Remove an admin. Their activity log entries stay, but are detached from the account.
router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);

  const admin = await loadAdmin(id);
  if (!admin) {
    return res.status(403).json({ message: "Only admin accounts can be managed here." });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    await conn.query("UPDATE activity_logs SET user_id = NULL WHERE user_id = ?", [id]);
    await conn.query("DELETE FROM users WHERE id = ?", [id]);

    await conn.commit();
    await logActivity(req.user.id, "ADMIN_DELETED", `${admin.full_name} (${admin.email})`);
    res.json({ message: "Admin deleted successfully" });
  } catch (error) {
    await conn.rollback();
    console.error("Error deleting admin:", error);
    res.status(500).json({ message: "Failed to delete the admin" });
  } finally {
    conn.release();
  }
});

module.exports = router;