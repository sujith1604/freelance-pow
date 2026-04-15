const express = require("express");
const router = express.Router();
const { addReview, getReviews } = require("../controllers/reviewController");
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/", verifyToken, addReview);
router.get("/:id", getReviews);

module.exports = router;