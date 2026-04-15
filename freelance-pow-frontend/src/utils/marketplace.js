const PACKAGE_NAMES = ["Basic", "Standard", "Premium"];

const categoryGradients = {
  design: ["#ffe7d6", "#ffc4a6"],
  developer: ["#dff5eb", "#9fe4bf"],
  writer: ["#f9ebff", "#dfc2ff"],
  video: ["#e2efff", "#b9d5ff"],
  marketing: ["#fff2d8", "#ffd28f"],
  default: ["#edf1f7", "#ced8e6"],
};

export const getImageUrl = (path) => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `http://localhost:3001${path}`;
};

export const getGigVisual = (gig = {}, index = 0) => {
  const image =
    gig.thumbnail ||
    gig.image ||
    gig.coverImage ||
    gig.imageUrl ||
    gig.thumbnailUrl ||
    gig.previewImage ||
    "";

  if (image) {
    return { type: "image", src: getImageUrl(image) };
  }

  const key = (gig.category || "").toLowerCase();
  const [start, end] = categoryGradients[key] || categoryGradients.default;
  const icons = ["💼", "🎨", "💻", "✍️", "🎬", "📈"];

  return {
    type: "placeholder",
    label: gig.title?.slice(0, 2)?.toUpperCase() || icons[index % icons.length],
    background: `linear-gradient(135deg, ${start}, ${end})`,
  };
};

export const normalizePackages = (gig = {}) => {
  const rawPackages =
    gig.packages ||
    gig.tiers ||
    gig.pricingTiers ||
    gig.packageOptions ||
    [];

  const packages = Array.isArray(rawPackages) && rawPackages.length
    ? rawPackages.map((pkg, index) => ({
        name: pkg.name || PACKAGE_NAMES[index] || `Package ${index + 1}`,
        title: pkg.title || pkg.name || PACKAGE_NAMES[index] || `Package ${index + 1}`,
        description: pkg.description || pkg.details || "Package details coming soon.",
        price: Number(pkg.price || pkg.amount || 0) || 0,
        deliveryDays: Number(pkg.deliveryDays || pkg.deliveryTime || pkg.days || 0) || 0,
        revisions: pkg.revisions ?? pkg.revisionCount ?? "Unlimited",
        features: Array.isArray(pkg.features)
          ? pkg.features.filter(Boolean)
          : String(pkg.features || pkg.includes || "")
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
      }))
    : [];

  if (packages.length) return packages;

  const fallbackPrice = Number(gig.price || gig.startingPrice || gig.amount || 0) || 0;
  return [
    {
      name: "Basic",
      title: "Basic",
      description: gig.description || "Core delivery package.",
      price: fallbackPrice,
      deliveryDays: Number(gig.deliveryDays || 3) || 3,
      revisions: gig.revisions ?? "2",
      features: Array.isArray(gig.features)
        ? gig.features.filter(Boolean)
        : ["Core delivery", "Direct communication", "Final handoff"],
    },
    {
      name: "Standard",
      title: "Standard",
      description: "Balanced package with extra polish and faster collaboration.",
      price: fallbackPrice ? Math.round(fallbackPrice * 1.6) : 0,
      deliveryDays: Math.max(Number(gig.deliveryDays || 3) - 1, 1),
      revisions: "4",
      features: ["Everything in Basic", "Priority support", "Extra refinement"],
    },
    {
      name: "Premium",
      title: "Premium",
      description: "Full-service package for the strongest final result.",
      price: fallbackPrice ? Math.round(fallbackPrice * 2.4) : 0,
      deliveryDays: Math.max(Number(gig.deliveryDays || 3) - 2, 1),
      revisions: "Unlimited",
      features: ["Everything in Standard", "Fastest delivery", "Advanced extras"],
    },
  ];
};

export const normalizeGig = (gig = {}) => {
  const packages = normalizePackages(gig);
  const lowestPrice = packages.reduce((min, pkg) => {
    if (!pkg.price) return min;
    return min === 0 ? pkg.price : Math.min(min, pkg.price);
  }, 0);

  return {
    ...gig,
    packages,
    price: Number(gig.price || gig.startingPrice || lowestPrice || 0) || 0,
    skills: Array.isArray(gig.skills)
      ? gig.skills.filter(Boolean)
      : String(gig.skills || gig.tags || gig.stack || "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
  };
};

export const extractOrders = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  const keys = [
    "orders",
    "data",
    "items",
    "results",
    "history",
    "purchases",
    "sales",
  ];

  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
  }

  return [];
};

export const normalizeOrder = (order = {}, userId = "") => {
  const packageName =
    order.packageName ||
    order.selectedPackage ||
    order.tier ||
    order.plan ||
    "Basic";
  const amount = Number(order.amount || order.total || order.price || 0) || 0;
  const seller = order.sellerId || order.freelancerId || order.seller || {};
  const buyer = order.buyerId || order.clientId || order.userId || {};
  const sellerId = seller?._id || seller;
  const buyerId = buyer?._id || buyer;

  return {
    ...order,
    id: order._id || order.id || order.orderId,
    amount,
    packageName,
    status: order.status || order.paymentStatus || order.orderStatus || "processing",
    createdAt: order.createdAt || order.updatedAt || new Date().toISOString(),
    seller,
    buyer,
    sellerId,
    buyerId,
    isSeller: String(sellerId) === String(userId),
    isBuyer: String(buyerId) === String(userId),
    gigTitle:
      order.gigTitle ||
      order.gigId?.title ||
      order.gig?.title ||
      order.title ||
      "Service order",
    counterpartyName:
      String(sellerId) === String(userId)
        ? buyer?.name || order.buyerName || "Client"
        : seller?.name || order.sellerName || "Freelancer",
  };
};

export const uniqueSkills = (...sources) => {
  const set = new Set();

  sources.flat().forEach((item) => {
    if (!item) return;
    if (Array.isArray(item)) {
      item.forEach((value) => value && set.add(String(value).trim()));
      return;
    }
    String(item)
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
      .forEach((value) => set.add(value));
  });

  return Array.from(set);
};
