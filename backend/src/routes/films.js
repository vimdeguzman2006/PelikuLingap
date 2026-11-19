const express = require("express");
const router = express.Router();
const db = require("../config/db");
const nextId = require("../utils/nextId");
const { requireLogin, requireRole } = require("../middleware/auth");

const GENRES = [
  "Comedy",
  "Drama",
  "Horror",
  "Science Fiction (Sci-Fi)",
  "Thriller & Suspense",
  "Crime & Mystery",
  "Romance",
  "Fantasy",
  "Western",
  "Adventure",
  "Musical",
  "Documentary",
  "Animation",
  "Experimental / Art House"
];
const RATINGS = ["G", "PG", "R-13", "R-16", "R-18"];
const STATUSES = ["Now Showing", "Coming Soon", "Archived"];

function isValidFilm(body) {
  const { title, genre, rating, duration_minutes, status } = body;
  return (
    typeof title === "string" &&
    title.trim() !== "" &&
    GENRES.includes(genre) &&
    RATINGS.includes(rating) &&
    Number.isInteger(Number(duration_minutes)) &&
    Number(duration_minutes) > 0 &&
    STATUSES.includes(status)
  );
}

// GET: Load films (optional ?search= &genre= &status=)
router.get("/", async (req, res) => {
  try {
    const { search, genre, status } = req.query;
    let sql = `
      SELECT films.*,
             (SELECT COUNT(*) FROM showtimes st WHERE st.film_id = films.id) AS showtime_count
      FROM films
      WHERE 1 = 1
    `;
    const params = [];

    if (search) {
      sql += " AND title LIKE ?";
      params.push(`%${search}%`);
    }
    if (genre) {
      sql += " AND genre = ?";
      params.push(genre);
    }
    if (status) {
      sql += " AND status = ?";
      params.push(status);
    }

    sql += " ORDER BY id";
    const [films] = await db.query(sql, params);
    res.json(films);
  } catch (error) {
    console.error("Error loading films:", error);
    res.status(500).json({ message: "Failed to load films" });
  }
});

// GET: One film
router.get("/:id", async (req, res) => {
  try {
    const [films] = await db.query("SELECT * FROM films WHERE id = ?", [
      Number(req.params.id)
    ]);
    if (films.length === 0) {
      return res.status(404).json({ message: "Film not found." });
    }
    res.json(films[0]);
  } catch (error) {
    console.error("Error loading film:", error);
    res.status(500).json({ message: "Failed to load film" });
  }
});

// Everything below this line is admin only
router.use(requireLogin, requireRole("admin"));

// POST: Add a film
router.post("/", async (req, res) => {
  try {
    if (!isValidFilm(req.body)) {
      return res.status(400).json({ message: "Please enter valid film details." });
    }
    const { title, genre, duration_minutes, rating, synopsis, poster_url, status } = req.body;

    const id = await nextId("films");
    await db.query(
      `INSERT INTO films (id, title, genre, duration_minutes, rating, synopsis, poster_url, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, title.trim(), genre, Number(duration_minutes), rating,
       synopsis || "", poster_url || "", status]
    );
    res.status(201).json({ message: "Film saved successfully", id });
  } catch (error) {
    console.error("Error saving film:", error);
    res.status(500).json({ message: "Failed to save film" });
  }
});

// PUT: Update a film
router.put("/:id", async (req, res) => {
  try {
    if (!isValidFilm(req.body)) {
      return res.status(400).json({ message: "Please enter valid film details." });
    }
    const { title, genre, duration_minutes, rating, synopsis, poster_url, status } = req.body;
    const filmId = Number(req.params.id);

    // A film's duration is locked once it has showtimes
    const [current] = await db.query(
      "SELECT duration_minutes FROM films WHERE id = ?",
      [filmId]
    );
    if (current.length === 0) {
      return res.status(404).json({ message: "Film not found." });
    }
    if (Number(duration_minutes) !== current[0].duration_minutes) {
      const [used] = await db.query(
        "SELECT COUNT(*) AS n FROM showtimes WHERE film_id = ?",
        [filmId]
      );
      if (used[0].n > 0) {
        return res.status(400).json({
          message: "This film already has showtimes, so its duration can't be changed."
        });
      }
    }

    await db.query(
      `UPDATE films
       SET title = ?, genre = ?, duration_minutes = ?, rating = ?,
           synopsis = ?, poster_url = ?, status = ?
       WHERE id = ?`,
      [title.trim(), genre, Number(duration_minutes), rating,
       synopsis || "", poster_url || "", status, filmId]
    );
    res.json({ message: "Film updated successfully" });
  } catch (error) {
    console.error("Error updating film:", error);
    res.status(500).json({ message: "Failed to update film" });
  }
});

// DELETE: Remove a film
router.delete("/:id", async (req, res) => {
  try {
    const [result] = await db.query("DELETE FROM films WHERE id = ?", [
      Number(req.params.id)
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Film not found." });
    }
    res.json({ message: "Film deleted successfully" });
  } catch (error) {
    // A film that already has showtimes can't be deleted
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(400).json({
        message: "This film has showtimes. Delete its showtimes first, or set it to Archived."
      });
    }
    console.error("Error deleting film:", error);
    res.status(500).json({ message: "Failed to delete film" });
  }
});

module.exports = router;