const crypto = require("crypto");
const Work = require("../models/Work");
const User = require("../models/User");
const Gig = require("../models/Gig");
const { findBestWorkMatch } = require("../services/similarityService");
const { validateProofLink } = require("../services/proofValidationService");
const { scoreGigMatch } = require("../services/gigMatchService");
const { evaluateSubmission } = require("../services/aiValidationService");

const buildHash = (content, userId) =>
  crypto
    .createHash("sha256")
    .update(`${content}${userId}${Date.now()}`)
    .digest("hex");

const updateReputation = async ({ userId, status, proofScore }) => {
  const user = await User.findById(userId);
  if (!user) return null;

  if (status === "verified") {
    user.reputationScore += 10 + Math.round((proofScore || 0) * 20);
  } else if (status === "pending") {
    user.reputationScore += 2;
  } else if (status === "rejected") {
    user.reputationScore = Math.max((user.reputationScore || 0) - 5, 0);
  }

  await user.save();
  return user;
};

// SUBMIT WORK
exports.submitWork = async (req, res) => {
  try {
    const { userId, content, proofLink, rating } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "User id is required" });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ message: "Content is required" });
    }

    const trimmedContent = content.trim();

    const [existingWorks, gig] = await Promise.all([
      Work.find({ userId: { $ne: userId } }).select("_id content"),
      Gig.findOne({ userId }).sort({ createdAt: -1 }),
    ]);

    const similarityResult = await findBestWorkMatch(trimmedContent, existingWorks);
    const proofResult = await validateProofLink(proofLink, trimmedContent);
    const gigMatchResult = await scoreGigMatch({ gig, content: trimmedContent });
    const aiDecision = await evaluateSubmission({
      gig,
      content: trimmedContent,
      proofLink,
      similarityScore: similarityResult.similarityScore,
      gigMatchScore: gigMatchResult.gigMatchScore,
      proofScore: proofResult.proofScore,
      freelancerType: gigMatchResult.freelancerType,
    });

    const status = aiDecision.status;
    const hash = buildHash(trimmedContent, userId);

    const newWork = new Work({
      userId,
      content: trimmedContent,
      hash,
      status,
      similarityScore: similarityResult.similarityScore,
      matchedWorkId: similarityResult.matchedWorkId,
      proofLink,
      proofScore: proofResult.proofScore,
      proofType: proofResult.proofType,
      freelancerType: gigMatchResult.freelancerType,
      gigMatchScore: gigMatchResult.gigMatchScore,
      gigMatchReason: gigMatchResult.gigMatchReason,
      aiConfidence: aiDecision.aiConfidence,
      finalRisk: aiDecision.finalRisk,
      decisionReason: aiDecision.decisionReason,
      validationDetails: {
        ...aiDecision.validationDetails,
        similarityProvider: similarityResult.similarityProvider,
        proofReason: proofResult.proofReason,
      },
      rating,
      verifiedAt: status === "verified" ? new Date() : null,
    });

    await newWork.save();

    const io = req.app.get("io");
    if (io) {
      io.emit("newWork", newWork);
    }

    const user = await updateReputation({
      userId,
      status,
      proofScore: proofResult.proofScore,
    });

    if (io && user) {
      io.emit("userUpdated", {
        userId,
        reputationScore: user.reputationScore,
      });
    }

    res.json({
      message: "Work processed",
      hash,
      status,
      similarityScore: similarityResult.similarityScore,
      matchedWorkId: similarityResult.matchedWorkId,
      proofScore: proofResult.proofScore,
      proofType: proofResult.proofType,
      gigMatchScore: gigMatchResult.gigMatchScore,
      gigMatchReason: gigMatchResult.gigMatchReason,
      freelancerType: gigMatchResult.freelancerType,
      aiConfidence: aiDecision.aiConfidence,
      finalRisk: aiDecision.finalRisk,
      decisionReason: aiDecision.decisionReason,
      validationDetails: newWork.validationDetails,
      reputationScore: user?.reputationScore,
    });
  } catch (error) {
    console.error("Submit Work Error:", error);
    res.status(500).json({ error: error.message });
  }
};

// GET USER WORKS
exports.getUserWorks = async (req, res) => {
  try {
    const { userId } = req.params;
    const works = await Work.find({ userId }).sort({ createdAt: -1 });
    res.json(works);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET ALL WORKS (WITH SEARCH)
exports.getAllWorks = async (req, res) => {
  try {
    const { type, search } = req.query;

    const filter = {};

    if (type) {
      filter.freelancerType = type;
    }

    if (search) {
      filter.content = { $regex: search, $options: "i" };
    }

    const works = await Work.find(filter).sort({ createdAt: -1 }).limit(20);

    res.json(works);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET WORKS BY TYPE (for Home page buttons)
exports.getWorksByType = async (req, res) => {
  try {
    const type = req.params.type;

    const works = await Work.find({
      freelancerType: new RegExp(type, "i"),
    }).sort({ createdAt: -1 });

    res.json(works);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// SEARCH WORKS
exports.searchWorks = async (req, res) => {
  try {
    const query = req.query.query;

    const works = await Work.find({
      content: { $regex: query, $options: "i" },
    }).sort({ createdAt: -1 });

    res.json(works);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
