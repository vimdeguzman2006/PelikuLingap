const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { requireLogin } = require("../middleware/auth");

// POST: Customer registration
router.post("/register", async (req, res) => {
  try {
    const { full_name, email, password, accepted_terms } = req.body;

    if (
      typeof full_name !== "string" || !full_name.trim() ||
      typeof email !== "string" || !email.includes("@") ||
      typeof password !== "string" || password.length < 6
    ) {
      return res.status(400).json({
        message: "Enter your name, a valid email, and a password of at least 6 characters."
      });
    }
    if (accepted_terms !== true) {
      return res.status(400).json({
        message: "You must agree to the Terms and Conditions."
      });
    }

    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [
      email.trim().toLowerCase()
    ]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "That email is already registered." });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      `INSERT INTO users (full_name, email, password_hash, role, terms_accepted_at)
       VALUES (?, ?, ?, 'customer', NOW())`,
      [full_name.trim(), email.trim().toLowerCase(), passwordHash]
    );

    await logActivity(result.insertId, "REGISTER", `New customer: ${email.trim().toLowerCase()}`);
    res.status(201).json({ message: "Account created. You can log in now." });
  } catch (error) {
    console.error("Error registering:", error);
    res.status(500).json({ message: "Failed to create account" });
  }
});

// POST: Login (all roles)
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Enter your email and password." });
    }

    const [users] = await db.query("SELECT * FROM users WHERE email = ?", [
      email.trim().toLowerCase()
    ]);
    const user = users[0];

    // Same message for wrong email and wrong password, on purpose
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: "Incorrect email or password." });
    }

    const token = jwt.sign(
      { id: user.id, full_name: user.full_name, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    await logActivity(user.id, "LOGIN", `${user.role} logged in`);
    res.json({
      token,
      user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role }
    });
  } catch (error) {
    console.error("Error logging in:", error);
    res.status(500).json({ message: "Failed to log in" });
  }
});

// GET: Who am I (needs a valid token)
router.get("/me", requireLogin, (req, res) => {
  res.json(req.user);
});

module.exports = router;