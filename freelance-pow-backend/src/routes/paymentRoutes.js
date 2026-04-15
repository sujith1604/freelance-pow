const router = require("express").Router();
const { createPayment, verifyPayment } = require("../controllers/paymentController");
const { verifyToken } = require("../middleware/authMiddleware");

// 🔹 Create payment order
router.post("/:id", verifyToken, createPayment);

// 🔹 Verify payment after Razorpay success
router.post("/verify", verifyToken, verifyPayment);

module.exports = router;