const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  gigId: { type: mongoose.Schema.Types.ObjectId, ref: "Gig" },
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

  status: {
    type: String,
    default: "pending" // pending → completed
  }

}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);