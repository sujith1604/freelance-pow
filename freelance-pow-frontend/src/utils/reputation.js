const TIERS = [
  { min: 85, label: "Elite Expert", tone: "green" },
  { min: 65, label: "Top Rated", tone: "green" },
  { min: 40, label: "Rising Talent", tone: "blue" },
  { min: 0, label: "New Seller", tone: "yellow" },
];

const MILESTONES = [0, 20, 40, 65, 85, 100];

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));

const scale = (value, maxInput, maxOutput) => {
  if (maxInput <= 0) return 0;
  return clamp(Math.round((value / maxInput) * maxOutput), 0, maxOutput);
};

const daysSince = (dateValue) => {
  if (!dateValue) return Number.POSITIVE_INFINITY;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return Number.POSITIVE_INFINITY;
  return (Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24);
};

export function getReputationTier(score = 0) {
  return TIERS.find((tier) => score >= tier.min) || TIERS[TIERS.length - 1];
}

export function getNextMilestone(score = 0) {
  const next = MILESTONES.find((value) => value > score);
  return next ?? null;
}

export function getMilestoneProgress(score = 0) {
  const currentFloor = [...MILESTONES].reverse().find((value) => value <= score) ?? 0;
  const next = getNextMilestone(score);

  if (!next) return 100;

  const span = next - currentFloor || 1;
  return Math.max(0, Math.min(100, Math.round(((score - currentFloor) / span) * 100)));
}

export function calculateReputationScore({
  user = {},
  works = [],
  reviews = [],
  hasGig = false,
}) {
  const verifiedWorks = works.filter((work) => work.status === "verified");
  const pendingWorks = works.filter((work) => work.status === "pending");
  const proofLinkedWorks = works.filter((work) => Boolean(work.proofLink));
  const recentVerifiedWorks = verifiedWorks.filter((work) => daysSince(work.createdAt) <= 90);
  const reviewCount = user.reviewCount ?? reviews.length;
  const avgRating = user.avgRating ?? (reviews.length
    ? reviews.reduce((sum, review) => sum + (review.rating || 0), 0) / reviews.length
    : 0);

  const profileTrust = clamp(
    (user.profilePic ? 8 : 0) +
    (user.jobTitle ? 6 : 0) +
    (hasGig ? 6 : 0),
    0,
    20
  );

  const workProof = clamp(
    (works.length > 0 ? 6 : 0) +
    scale(verifiedWorks.length, 3, 16) +
    (works.length > 0 ? Math.round((proofLinkedWorks.length / works.length) * 8) : 0),
    0,
    30
  );

  const clientSatisfaction = clamp(
    scale(reviewCount, 5, 15) +
    (reviewCount > 0 ? Math.round((avgRating / 5) * 20) : 0),
    0,
    35
  );

  const momentum = clamp(
    scale(recentVerifiedWorks.length, 2, 8) +
    scale(verifiedWorks.length, 4, 4) +
    (pendingWorks.length === 0 && works.length > 0 ? 3 : 0),
    0,
    15
  );

  const score = clamp(profileTrust + workProof + clientSatisfaction + momentum, 0, 100);

  const breakdown = [
    {
      label: "Profile trust",
      score: profileTrust,
      max: 20,
      hint: "Photo, specialization, and a live gig make the profile feel safer to hire.",
    },
    {
      label: "Proof of work",
      score: workProof,
      max: 30,
      hint: "Verified projects and strong proof links make the score harder to game.",
    },
    {
      label: "Client satisfaction",
      score: clientSatisfaction,
      max: 35,
      hint: "Ratings and review count reward delivery quality, not just activity.",
    },
    {
      label: "Momentum",
      score: momentum,
      max: 15,
      hint: "Recent verified work and a clean queue show that performance is current.",
    },
  ];

  return {
    score,
    tier: getReputationTier(score),
    nextMilestone: getNextMilestone(score),
    progress: getMilestoneProgress(score),
    breakdown,
    metrics: {
      verifiedWorks: verifiedWorks.length,
      pendingWorks: pendingWorks.length,
      proofLinkedWorks: proofLinkedWorks.length,
      recentVerifiedWorks: recentVerifiedWorks.length,
      reviewCount,
      avgRating,
    },
  };
}

export function getReputationInsights({
  user = {},
  works = [],
  reviews = [],
  hasGig = false,
}) {
  const reputation = calculateReputationScore({ user, works, reviews, hasGig });
  const { metrics } = reputation;

  const trustSignals = [
    {
      label: "Verified work",
      value: metrics.verifiedWorks,
      hint: metrics.verifiedWorks > 0 ? "On-chain proof boosts buyer confidence." : "No verified portfolio items yet.",
    },
    {
      label: "Client reviews",
      value: metrics.reviewCount,
      hint: metrics.reviewCount > 0 ? "Recent reviews help convert more buyers." : "Reviews are still missing.",
    },
    {
      label: "Average rating",
      value: metrics.reviewCount > 0 ? `${metrics.avgRating.toFixed(1)}/5` : "No rating yet",
      hint: metrics.reviewCount > 0 ? "Consistent quality protects your reputation." : "Ratings start after your first completed job.",
    },
    {
      label: "Recent momentum",
      value: `${metrics.recentVerifiedWorks} active`,
      hint: metrics.recentVerifiedWorks > 0 ? "Fresh proof tells buyers you are actively delivering." : "Recent work activity is still quiet.",
    },
    {
      label: "Profile strength",
      value: `${[user.profilePic, user.jobTitle, hasGig].filter(Boolean).length}/3`,
      hint: "Photo, role, and live gig make your profile feel trustworthy.",
    },
  ];

  const opportunities = [];

  if (!user.profilePic) {
    opportunities.push({
      title: "Upload a profile photo",
      impact: "+8 trust points",
      description: "A real profile image is one of the fastest ways to make buyers trust your account.",
    });
  }

  if (!user.jobTitle) {
    opportunities.push({
      title: "Add a clear specialization",
      impact: "+6 profile points",
      description: "A focused title helps buyers understand your value in one glance.",
    });
  }

  if (!hasGig) {
    opportunities.push({
      title: "Publish an active gig",
      impact: "+6 profile points",
      description: "A live offer gives buyers a direct way to hire you and strengthens profile trust.",
    });
  }

  if (works.length === 0) {
    opportunities.push({
      title: "Submit your first work entry",
      impact: "+6 proof points",
      description: "Adding work is the first real proof signal in the system.",
    });
  }

  if (works.length > 0 && metrics.verifiedWorks === 0) {
    opportunities.push({
      title: "Get at least one project verified",
      impact: "High impact",
      description: "Verified portfolio items carry much more weight than unverified activity.",
    });
  }

  if (metrics.proofLinkedWorks < works.length) {
    opportunities.push({
      title: "Attach proof links to every submission",
      impact: "Up to +8 proof points",
      description: "GitHub, Figma, YouTube, or live project links make the work more credible.",
    });
  }

  if (metrics.reviewCount === 0) {
    opportunities.push({
      title: "Earn your first client review",
      impact: "High impact",
      description: "Reviews are the strongest public signal that clients were happy with the work.",
    });
  } else if (metrics.reviewCount < 5) {
    opportunities.push({
      title: "Reach 5 reviews",
      impact: `+${15 - scale(metrics.reviewCount, 5, 15)} satisfaction points available`,
      description: "A wider review base makes your score feel reliable instead of early-stage.",
    });
  }

  if (metrics.reviewCount > 0 && metrics.avgRating < 4.8) {
    opportunities.push({
      title: "Raise your average rating",
      impact: "Up to +20 quality points",
      description: "Clearer deliverables, faster responses, and fewer revisions can lift your score quickly.",
    });
  }

  if (metrics.recentVerifiedWorks === 0 && metrics.verifiedWorks > 0) {
    opportunities.push({
      title: "Add fresh verified work",
      impact: "+8 momentum points",
      description: "Recent wins matter more than an old portfolio when buyers compare active freelancers.",
    });
  }

  return {
    ...reputation,
    trustSignals,
    opportunities: opportunities.slice(0, 5),
  };
}
