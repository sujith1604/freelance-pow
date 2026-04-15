const Review = require("../models/Review");
const User = require("../models/User");

// 🔹 Add review
exports.addReview = async (req, res) => {
  try {
    const { freelancerId, rating, comment } = req.body;
    const reviewerId = req.user.userId;

    // ❌ Prevent self-review
    if (freelancerId === reviewerId) {
      return res.status(400).json({ message: "You cannot review yourself" });
    }

    // 🔒 Prevent duplicate reviews (1 review per user per freelancer)
    let review = await Review.findOne({ freelancerId, reviewerId });

    if (review) {
      // 🔄 Update existing review instead of creating new
      review.rating = rating;
      review.comment = comment;
      await review.save();
    } else {
      review = await Review.create({
        freelancerId,
        reviewerId,
        rating,
        comment
      });
    }

    // 🔥 Recalculate reputation using average rating
    const reviews = await Review.find({ freelancerId });

    const avgRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    const reputationScore = Math.round(avgRating * 20); // 5★ → 100

    await User.findByIdAndUpdate(freelancerId, {
      reputationScore,
      avgRating,
      reviewCount: reviews.length
    });

    res.json({
      message: review.isNew ? "Review added" : "Review updated",
      review,
      reputationScore
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 🔹 Get reviews
exports.getReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      freelancerId: req.params.id
    }).populate("reviewerId", "name");

    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};