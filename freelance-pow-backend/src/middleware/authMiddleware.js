const jwt = require("jsonwebtoken");

// 🔐 Verify token
exports.verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ message: "No token provided" });
  }

  // 🔥 Extract token from "Bearer <token>"
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : authHeader;

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "secret123"
    );

    req.user = decoded;

    console.log("✅ TOKEN VERIFIED:", decoded);

    console.log("HEADERS:", req.headers.authorization);

    next();
  } catch (err) {
    console.log("❌ TOKEN ERROR:", err.message);
    return res.status(401).json({ message: "Invalid token" });
  }
};

// 👑 Admin check
exports.isAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access only" });
  }
  next();
};