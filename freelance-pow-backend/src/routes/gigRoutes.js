const express = require("express");
const router = express.Router();

const { createGig, getGigs, getGigById } = require("../controllers/gigController");
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/", verifyToken, createGig);
router.get("/", getGigs);
router.get("/:id", getGigById);

module.exports = router;