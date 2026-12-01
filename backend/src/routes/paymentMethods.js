const express = require("express");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { requireLogin, requireRole } = require("../middleware/auth");

// Customers only
router.use(requireLogin, requireRole("customer"));

const PROVIDERS = {
  GCash: "wallet",
  Maya: "wallet",
  Visa: "card",
  Mastercard: "card",
  BDO: "bank"
};
const MAX_METHODS = 5;

// The standard check that a card number is real (Luhn)
function luhnValid(number) {
  let sum = 0;
  let double = false;
  for (let i = number.length - 1; i >= 0; i--) {
    let digit = Number(number[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

// Returns an error message, or null when "MM/YY" is valid and not expired
function checkExpiry(value) {
  if (typeof value !== "string" || !/^(0[1-9]|1[0-2])\/\d{2}$/.test(value)) {
    return "Enter the expiry like 08/29.";
  }
  const month = Number(value.slice(0, 2));
  const year = 2000 + Number(value.slice(3));
  const now = new Date();
  const thisYear = now.getFullYear();
  const thisMonth = now.getMonth() + 1;
  if (year < thisYear || (year === thisYear && month < thisMonth)) {
    return "That card has expired.";
  }
  return null;
}

// Checks the number for a provider. Returns { last4, expiry } or { error }.
// Only the last 4 digits ever leave this function. The full number is never saved.
function checkMethod(provider, rawNumber, rawExpiry) {
  const kind = PROVIDERS[provider];
  if (!kind) return { error: "Choose a payment provider." };

  const number = String(rawNumber || "").replace(/[\s-]/g, "");
  if (!/^\d+$/.test(number)) return { error: "Enter the number using digits only." };

  if (kind === "wallet") {
    if (!/^09\d{9}$/.test(number)) {
      return { error: `${provider} needs a mobile number like 09171234567.` };
    }
    return { last4: number.slice(-4), expiry: null };
  }

  if (kind === "bank") {
    if (number.length < 10 || number.length > 16) {
      return { error: "A BDO account or card number has 10 to 16 digits." };
    }
    return { last4: number.slice(-4), expiry: null };
  }

  // Cards
  if (number.length !== 16 || !luhnValid(number)) {
    return { error: "That card number isn't valid." };
  }
  if (provider === "Visa" && number[0] !== "4") {
    return { error: "A Visa card number starts with 4." };
  }
  if (provider === "Mastercard") {
    const two = Number(number.slice(0, 2));
    const four = Number(number.slice(0, 4));
    const ok = (two >= 51 && two <= 55) || (four >= 2221 && four <= 2720);
    if (!ok) return { error: "That isn't a Mastercard number." };
  }
  const expiryProblem = checkExpiry(rawExpiry);
  if (expiryProblem) return { error: expiryProblem };

  return { last4: number.slice(-4), expiry: rawExpiry };
}

// GET: My saved methods
router.get("/", async (req, res) => {
  try {
    const [methods] = await db.query(
      `SELECT id, provider, nickname, last4, expiry, is_default
       FROM payment_methods
       WHERE user_id = ?
       ORDER BY is_default DESC, id`,
      [req.user.id]
    );
    res.json(methods);
  } catch (error) {
    console.error("Error loading payment methods:", error);
    res.status(500).json({ message: "Failed to load payment methods" });
  }
});

// POST: Add a method
router.post("/", async (req, res) => {
  try {
    const { provider, number, expiry } = req.body;
    const result = checkMethod(provider, number, expiry);
    if (result.error) {
      return res.status(400).json({ message: result.error });
    }

    const [existing] = await db.query(
      "SELECT provider, last4 FROM payment_methods WHERE user_id = ?",
      [req.user.id]
    );
    if (existing.length >= MAX_METHODS) {
      return res.status(400).json({ message: `You can save up to ${MAX_METHODS} payment methods.` });
    }
    if (existing.some((m) => m.provider === provider && m.last4 === result.last4)) {
      return res.status(409).json({ message: "That payment method is already saved." });
    }

    let nickname = typeof req.body.nickname === "string" ? req.body.nickname.trim() : "";
    if (nickname.length > 40) {
      return res.status(400).json({ message: "The nickname can be up to 40 characters." });
    }
    if (!nickname) nickname = `${provider} ending ${result.last4}`;

    // The first method saved becomes the default
    const isDefault = existing.length === 0 ? 1 : 0;

    await db.query(
      `INSERT INTO payment_methods (user_id, provider, nickname, last4, expiry, is_default)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, provider, nickname, result.last4, result.expiry, isDefault]
    );
    await logActivity(req.user.id, "PAYMENT_ADDED", `${provider} ending ${result.last4}`);
    res.status(201).json({ message: "Payment method saved." });
  } catch (error) {
    console.error("Error saving payment method:", error);
    res.status(500).json({ message: "Failed to save the payment method" });
  }
});

// PUT: Make a method the default
router.put("/:id/default", async (req, res) => {
  const id = Number(req.params.id);
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT id FROM payment_methods WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Payment method not found." });
    }

    await conn.query("UPDATE payment_methods SET is_default = 0 WHERE user_id = ?", [req.user.id]);
    await conn.query("UPDATE payment_methods SET is_default = 1 WHERE id = ?", [id]);

    await conn.commit();
    res.json({ message: "Default payment method updated." });
  } catch (error) {
    await conn.rollback();
    console.error("Error setting default:", error);
    res.status(500).json({ message: "Failed to update the default" });
  } finally {
    conn.release();
  }
});

// PUT: Edit the nickname (and the expiry of a card)
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await db.query(
      "SELECT provider, last4 FROM payment_methods WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Payment method not found." });
    }
    const method = rows[0];

    let nickname = typeof req.body.nickname === "string" ? req.body.nickname.trim() : "";
    if (nickname.length > 40) {
      return res.status(400).json({ message: "The nickname can be up to 40 characters." });
    }
    if (!nickname) nickname = `${method.provider} ending ${method.last4}`;

    let expiry = null;
    if (PROVIDERS[method.provider] === "card") {
      const expiryProblem = checkExpiry(req.body.expiry);
      if (expiryProblem) {
        return res.status(400).json({ message: expiryProblem });
      }
      expiry = req.body.expiry;
    }

    await db.query("UPDATE payment_methods SET nickname = ?, expiry = ? WHERE id = ?", [
      nickname,
      expiry,
      id
    ]);
    await logActivity(req.user.id, "PAYMENT_UPDATED", `${method.provider} ending ${method.last4}`);
    res.json({ message: "Payment method updated." });
  } catch (error) {
    console.error("Error updating payment method:", error);
    res.status(500).json({ message: "Failed to update the payment method" });
  }
});

// DELETE: Remove a method
router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT provider, last4, is_default FROM payment_methods WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Payment method not found." });
    }

    await conn.query("DELETE FROM payment_methods WHERE id = ?", [id]);

    // If the default was removed, the newest remaining method becomes the default
    if (rows[0].is_default) {
      await conn.query(
        `UPDATE payment_methods SET is_default = 1
         WHERE user_id = ? ORDER BY id DESC LIMIT 1`,
        [req.user.id]
      );
    }

    await conn.commit();
    await logActivity(req.user.id, "PAYMENT_REMOVED", `${rows[0].provider} ending ${rows[0].last4}`);
    res.json({ message: "Payment method removed." });
  } catch (error) {
    await conn.rollback();
    console.error("Error removing payment method:", error);
    res.status(500).json({ message: "Failed to remove the payment method" });
  } finally {
    conn.release();
  }
});

module.exports = router;