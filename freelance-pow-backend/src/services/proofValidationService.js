const categorizeProof = (proofLink = "") => {
  const link = proofLink.toLowerCase();

  if (!link) return "none";
  if (link.includes("github.com")) return "github";
  if (link.includes("behance.net") || link.includes("dribbble.com")) return "design";
  if (link.includes("medium.com") || link.includes("substack.com")) return "writing";
  if (link.includes("youtube.com") || link.includes("youtu.be") || link.includes("vimeo.com")) return "video";
  if (link.includes("linkedin.com")) return "linkedin";
  return "generic";
};

const validateProofLink = async (proofLink, content = "") => {
  const proofType = categorizeProof(proofLink);
  const lowerContent = String(content).toLowerCase();

  if (!proofLink) {
    return {
      proofScore: 0,
      proofType,
      proofReason: "No proof link was submitted.",
    };
  }

  let proofScore = 0.35;
  let proofReason = "Generic proof link provided.";

  if (proofType === "github") {
    proofScore = 0.9;
    proofReason = "GitHub proof link detected, which is strong technical evidence.";
  } else if (proofType === "design") {
    proofScore = 0.85;
    proofReason = "Design portfolio proof link detected.";
  } else if (proofType === "writing") {
    proofScore = 0.8;
    proofReason = "Published writing proof link detected.";
  } else if (proofType === "video") {
    proofScore = 0.8;
    proofReason = "Video proof link detected.";
  } else if (proofType === "linkedin") {
    proofScore = 0.55;
    proofReason = "LinkedIn proof link detected, but it is weaker than direct work artifacts.";
  }

  if (lowerContent.includes("github") && proofType === "github") {
    proofScore = Math.min(proofScore + 0.05, 1);
  }

  return {
    proofScore,
    proofType,
    proofReason,
  };
};

module.exports = {
  validateProofLink,
};
