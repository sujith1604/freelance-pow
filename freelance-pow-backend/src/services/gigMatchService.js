const { compareTexts } = require("./similarityService");

const detectType = (content = "") => {
  const text = String(content).toLowerCase();

  if (text.includes("website") || text.includes("code") || text.includes("mern") || text.includes("app")) return "developer";
  if (text.includes("design") || text.includes("ui") || text.includes("logo")) return "designer";
  if (text.includes("write") || text.includes("article") || text.includes("blog")) return "writer";
  if (text.includes("video") || text.includes("editing")) return "video";

  return "general";
};

const scoreGigMatch = async ({ gig, content }) => {
  const freelancerType = detectType(content);

  if (!gig) {
    return {
      gigMatchScore: 0.3,
      gigMatchReason: "No active gig was found, so validation used the submission text only.",
      freelancerType,
    };
  }

  const gigContext = [gig.title, gig.description, gig.category].filter(Boolean).join(". ");
  const semantic = await compareTexts(content, gigContext);

  let score = semantic.score * 0.7;
  const reasons = [];

  if ((gig.category || "").toLowerCase() && content.toLowerCase().includes(String(gig.category).toLowerCase())) {
    score += 0.15;
    reasons.push("submission mentions the gig category");
  }

  if ((gig.title || "").toLowerCase() && content.toLowerCase().includes(String(gig.title).toLowerCase())) {
    score += 0.15;
    reasons.push("submission references the gig title");
  }

  const gigMatchScore = Math.max(0, Math.min(score, 1));

  if (reasons.length === 0) {
    reasons.push("semantic comparison against gig title and description");
  }

  return {
    gigMatchScore,
    gigMatchReason: `Gig alignment based on ${reasons.join(" and ")}.`,
    freelancerType,
  };
};

module.exports = {
  detectType,
  scoreGigMatch,
};
