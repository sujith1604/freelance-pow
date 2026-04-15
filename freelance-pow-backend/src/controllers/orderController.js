const Order = require("../models/Order");
const Gig = require("../models/Gig");
const Razorpay = require("razorpay");
const crypto = require("crypto");

// CREATE ORDER (Integrates with Razorpay)
exports.createOrder = async (req, res) => {
  try {
    let gig = await Gig.findById(req.params.id);
    
    // Fallback: If not a Gig ID, maybe it's a User ID?
    if (!gig) {
        gig = await Gig.findOne({ userId: req.params.id });
    }

    if (!gig) return res.status(404).json({ message: "Gig not found" });
    if (String(gig.userId) === String(req.user.userId)) {
      return res.status(400).json({ message: "You cannot hire yourself" });
    }

    // Initialize Razorpay instance here so it always uses latest .env values
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_SECRET,
    });

    const priceToUse = gig.price || req.body.amount || 500;
    const amountInPaise = priceToUse * 100; // Razorpay expects amount in smallest currency unit

    // 1. Create order on Razorpay
    const options = {
      amount: amountInPaise,
      currency: "INR",
      receipt: "receipt_order_" + Date.now(),
    };
    const razorpayOrder = await razorpay.orders.create(options);

    // 2. Create local db order
    const order = await Order.create({
      gigId: gig._id,
      buyerId: req.user.userId,
      sellerId: gig.userId,
      status: "pending"
    });

    // 3. Send data back to frontend to initialize the payment widget
    res.json({
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      key: process.env.RAZORPAY_KEY_ID, // Frontend needs the Key ID dynamically
      internalOrderId: order._id
    });
  } catch (err) {
    console.error("Razorpay Error:", err);
    res.status(500).json({ message: "Error creating order with Razorpay" });
  }
};

// VERIFY PAYMENT SIGNATURE
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, internalOrderId } = req.body;

    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_SECRET)
      .update(body.toString())
      .digest("hex");

    if (expectedSignature === razorpay_signature) {
      if (internalOrderId) {
        // Mark local order as completed!
        await Order.findByIdAndUpdate(internalOrderId, { status: "completed" });
      }
      res.json({ success: true, message: "Payment verified successfully" });
    } else {
      res.status(400).json({ success: false, message: "Invalid payment signature" });
    }
  } catch (err) {
    console.error("Verification Error:", err);
    res.status(500).json({ message: "Payment verification failed" });
  }
};

// GET MY ORDERS
exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      $or: [
        { buyerId: req.user.userId },
        { sellerId: req.user.userId }
      ]
    }).populate("gigId");

    res.json(orders);
  } catch(err) {
    res.status(500).json({ message: "Error fetching orders" });
  }
};
