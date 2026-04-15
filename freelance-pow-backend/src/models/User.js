const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  reputationScore: { type: Number, default: 0 },
  avgRating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  role: {
    type: String,
    enum: ["user", "freelancer", "admin"],
    default: "user"
  },
  jobTitle: {
    type: String,
    default: ""
  }
});

module.exports = mongoose.model('User', UserSchema);
