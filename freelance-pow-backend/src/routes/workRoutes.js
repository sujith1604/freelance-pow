const express = require("express");
const router = express.Router();

const {
  submitWork,
  getUserWorks,
  getAllWorks,
  getWorksByType,
  searchWorks
} = require("../controllers/workController");

// Submit work
router.post("/submit", submitWork);

// 🔥 Get works by type (for Home page buttons)
router.get("/service/:type", getWorksByType);

// 🔥 Search works
router.get("/search", searchWorks);

// 🔥 Get all works (MUST be after specific routes)
router.get("/", getAllWorks);

// Get works by user (KEEP LAST)
router.get("/:userId", getUserWorks);

module.exports = router;