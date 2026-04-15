const mongoose = require("mongoose");

const gigSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

  title: String,
  description: String,
  price: Number,
  category: String,
  deliveryTime: Number,

  image: String,

  rating: { type: Number, default: 0 },
  reviewsCount: { type: Number, default: 0 }

}, { timestamps: true });

module.exports = mongoose.model("Gig", gigSchema);