const Gig = require("../models/Gig");

// CREATE GIG
exports.createGig = async (req, res) => {
  try {
    const { title, description, price, category, deliveryTime } = req.body;

    const gig = await Gig.create({
      userId: req.user.userId,
      title,
      description,
      price,
      category,
      deliveryTime
    });

    res.json(gig);
  } catch (err) {
    res.status(500).json({ message: "Error creating gig" });
  }
};

// GET GIG BY ID (Supports falling back to finding first gig by User ID)
exports.getGigById = async (req, res) => {
  try {
    let gig = await Gig.findById(req.params.id).populate("userId", "name profilePic");
    
    // If not found by Gig ID, try searching for any gig by this user
    if (!gig) {
      gig = await Gig.findOne({ userId: req.params.id }).populate("userId", "name profilePic");
    }

    if (!gig) return res.status(404).json({ message: "Gig not found" });
    res.json(gig);
  } catch (err) {
    // If ID is invalid format, it might be a user ID or just bad ID - stay silent and try findOne or error
    try {
        const gig = await Gig.findOne({ userId: req.params.id }).populate("userId", "name profilePic");
        if (gig) return res.json(gig);
    } catch(e) {}
    
    res.status(500).json({ message: "Error fetching gig" });
  }
};

// GET ALL GIGS
exports.getGigs = async (req, res) => {
  try {
    const gigs = await Gig.find().populate("userId", "name profilePic");
    res.json(gigs);
  } catch (err) {
    res.status(500).json({ message: "Error fetching gigs" });
  }
};