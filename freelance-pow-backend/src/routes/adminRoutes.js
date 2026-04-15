const express = require("express");
const router = express.Router();
const { verifyToken, isAdmin } = require("../middleware/authMiddleware");
const Work = require("../models/Work");
const User = require("../models/User");

// 🔹 Get all users
router.get("/users", verifyToken, isAdmin, async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: "Error fetching users" });
  }
});

// 🔹 Get all works
router.get("/works", verifyToken, isAdmin, async (req, res) => {
  try {
    const works = await Work.find().populate("userId", "name email");
    res.json(works);
  } catch (err) {
    res.status(500).json({ message: "Error fetching works" });
  }
});

// 🔹 Approve work
router.put("/work/:id/approve", verifyToken, isAdmin, async (req, res) => {
  try {
    const work = await Work.findByIdAndUpdate(
      req.params.id,
      { status: "verified", verifiedAt: new Date() },
      { new: true }
    );

    if (!work) return res.status(404).json({ message: "Work not found" });

    await User.findByIdAndUpdate(work.userId, {
      $inc: { reputationScore: 10 }
    });

    res.json(work);
  } catch (err) {
    res.status(500).json({ message: "Error approving work" });
  }
});

// 🔹 Reject work
router.put("/work/:id/reject", verifyToken, isAdmin, async (req, res) => {
  try {
    const work = await Work.findByIdAndUpdate(
      req.params.id,
      { status: "rejected" },
      { new: true }
    );

    if (!work) return res.status(404).json({ message: "Work not found" });

    await User.findByIdAndUpdate(work.userId, {
      $inc: { reputationScore: -5 }
    });

    res.json(work);
  } catch (err) {
    res.status(500).json({ message: "Error rejecting work" });
  }
});

// 🔥 Delete work
router.delete("/work/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const work = await Work.findById(req.params.id);

    if (!work) {
      return res.status(404).json({ message: "Work not found" });
    }

    // reduce reputation
    await User.findByIdAndUpdate(work.userId, {
      $inc: { reputationScore: -10 }
    });

    await work.deleteOne();

    res.json({ message: "Work deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting work" });
  }
});

// 🔄 Reset work to pending
router.put("/work/:id/reset", verifyToken, isAdmin, async (req, res) => {
  try {
    const work = await Work.findByIdAndUpdate(
      req.params.id,
      {
        status: "pending",
        verifiedAt: null
      },
      { new: true }
    );

    if (!work) {
      return res.status(404).json({ message: "Work not found" });
    }

    res.json(work);
  } catch (err) {
    res.status(500).json({ message: "Error resetting work" });
  }
});

module.exports = router;