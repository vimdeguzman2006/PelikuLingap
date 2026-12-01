const jwt = require("jsonwebtoken");
const db = require("../config/db");

// While a password change is required, only these requests are allowed
const ALLOWED_WHEN_PASSWORD_WEAK = [
  "/api/auth/me",
  "/api/profile/password",
  "/api/users/me/password"
];

// Checks the login token AND that the account is still active
async function requireLogin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Please log in." });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: "Session expired. Please log in again." });
  }

  try {
    const [rows] = await db.query(
      "SELECT id, full_name, role, station, status, must_change_password FROM users WHERE id = ?",
      [payload.id]
    );
    const account = rows[0];

    if (!account || account.status !== "active") {
      return res.status(401).json({ message: "Your account is no longer active." });
    }

    // A weak or temporary password must be changed before anything else works
    if (account.must_change_password) {
      const path = req.originalUrl.split("?")[0];
      if (!ALLOWED_WHEN_PASSWORD_WEAK.includes(path)) {
        return res.status(403).json({
          code: "PASSWORD_CHANGE_REQUIRED",
          message: "Please change your password to continue."
        });
      }
    }

    req.user = {
      id: account.id,
      full_name: account.full_name,
      role: account.role,
      station: account.station
    };
    next();
  } catch (error) {
    console.error("Error checking account:", error);
    res.status(500).json({ message: "Something went wrong." });
  }
}

// Checks that the logged in user has one of the allowed roles.
// A superadmin can do everything an admin can.
function requireRole(...roles) {
  return (req, res, next) => {
    const allowed =
      roles.includes(req.user.role) ||
      (req.user.role === "superadmin" && roles.includes("admin"));

    if (!allowed) {
      return res.status(403).json({ message: "You do not have access to this." });
    }
    next();
  };
}

// For cashiers, checks their station (counter, snack, or usher).
// Customers, admins, and superadmins are not affected by it.
function requireStation(...stations) {
  return (req, res, next) => {
    if (req.user.role === "cashier" && !stations.includes(req.user.station)) {
      return res.status(403).json({ message: "Your station can't do this." });
    }
    next();
  };
}

module.exports = { requireLogin, requireRole, requireStation };