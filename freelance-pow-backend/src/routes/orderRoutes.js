const router = require("express").Router();
const { createOrder, getMyOrders, verifyPayment } = require("../controllers/orderController");
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/verify", verifyPayment); // No token needed if Razorpay hits it natively, but frontend does it so we can keep it open or add verifyToken. Keeping open for webhooks flexibility.
router.post("/:id", verifyToken, createOrder);
router.get("/", verifyToken, getMyOrders);

module.exports = router;