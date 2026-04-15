const buildDecision = ({ similarityScore, gigMatchScore, proofScore }) => {
  if (similarityScore >= 0.85) {
    return {
      risk: "high",
      confidence: 0.92,
      status: "rejected",
      reason: "Submission is very similar to an existing work item, so it looks unsafe to auto-verify.",
    };
  }

  if (gigMatchScore < 0.4) {
    return {
      risk: "high",
      confidence: 0.86,
      status: "pending",
      reason: "Submission does not align strongly with the freelancer's active gig.",
    };
  }

  if (similarityScore >= 0.55 || proofScore < 0.5) {
    return {
      risk: "medium",
      confidence: 0.78,
      status: "pending",
      reason: "Submission needs manual review because either similarity is moderate or proof is weak.",
    };
  }

  return {
    risk: "low",
    confidence: 0.88,
    status: "verified",
    reason: "Submission aligns with the gig, has acceptable originality risk, and includes sufficient proof.",
  };
};

const evaluateSubmission = async ({
  gig,
  content,
  proofLink,
  similarityScore,
  gigMatchScore,
  proofScore,
  freelancerType,
}) => {
  const decision = buildDecision({ similarityScore, gigMatchScore, proofScore });

  return {
    finalRisk: decision.risk,
    aiConfidence: decision.confidence,
    status: decision.status,
    decisionReason: decision.reason,
    validationDetails: {
      evaluatedAgainstGig: Boolean(gig),
      gigTitle: gig?.title || null,
      proofLink: proofLink || null,
      freelancerType,
      signals: {
        similarityScore,
        gigMatchScore,
        proofScore,
      },
    },
  };
};

module.exports = {
  evaluateSubmission,
};
