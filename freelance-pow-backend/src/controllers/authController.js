console.log("AUTH CONTROLLER LOADED");

const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const axios = require('axios');

// 🔹 Regex validation
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

// 🔹 AI-lite Job Title Detection
const detectJobTitle = (text) => {
  const t = (text || "").toLowerCase();

  if (t.includes("video") || t.includes("edit")) return "Video Editor";
  if (t.includes("design") || t.includes("logo") || t.includes("ui")) return "Designer";
  if (t.includes("write") || t.includes("blog") || t.includes("article")) return "Writer";
  if (t.includes("code") || t.includes("mern") || t.includes("website") || t.includes("app")) return "Developer";

  return "Freelancer";
};

// 🔹 Generate Token
const generateToken = (user) => {
  return jwt.sign(
    { userId: user._id, role: user.role || "user" },
    process.env.JWT_SECRET || "secret123",
    { expiresIn: "1d" }
  );
};

// 🔹 Register User
exports.register = async (req, res) => {
  try {
    let { name, email, password, adminKey, jobTitle, role } = req.body;

    name = name?.trim();
    email = email?.toLowerCase().trim();
    password = password?.trim();
    // 🔥 Auto-detect job title (fallback if empty or vague)
    jobTitle = detectJobTitle(jobTitle || name);

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message: "Password must be 8+ chars, include uppercase, lowercase, number"
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let finalRole = role === "freelancer" ? "freelancer" : "user";
    if (adminKey && adminKey === (process.env.ADMIN_SECRET || "admin123")) {
      finalRole = "admin";
    }

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      reputationScore: 0,
      role: finalRole,
      jobTitle
    });

    res.status(201).json({
      message: "User registered successfully",
      userId: user._id,
      role: user.role || "user",
      jobTitle: user.jobTitle
    });

  } catch (error) {
    console.error("Register Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// 🔹 Login User
exports.login = async (req, res) => {
  console.log("LOGIN API HIT");
  
  try {
    let { email, password } = req.body;

    email = email?.toLowerCase().trim();
    password = password?.trim();

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // 🔥 Ensure role always exists
    if (!user.role) {
      user.role = "user";
    }

    console.log("LOGIN USER ROLE:", user.role);

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = generateToken(user);

    res.json({
      message: "Login successful",
      token,
      userId: user._id,
      role: user.role || "user",
      reputationScore: user.reputationScore,
      name: user.name,
      email: user.email,
      jobTitle: user.jobTitle,
      profilePic: user.profilePic || null
    });

  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// 🔹 Get All Users (Admin Only)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ reputationScore: -1 });

    res.json(users);
  } catch (error) {
    console.error("Get Users Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// 🔹 AI Search Users
exports.searchUsersAI = async (req, res) => {
  try {
    const { query } = req.body;

    if (!query) {
      return res.status(400).json({ message: "Query is required" });
    }

    const users = await User.find().select("-password");

    // 🔥 Call AI service
    const response = await axios.post("http://localhost:5001/search-users", {
      query,
      users
    });

    res.json(response.data);

  } catch (error) {
    console.error("AI Search Error:", error.message);
    res.status(500).json({ message: "AI search failed" });
  }
};

// 🔹 Get Single User (Profile)
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    console.error("Get User Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// 🔹 Delete User (Admin)
exports.deleteUser = async (req, res) => {
  try {
    const userId = req.params.id;

    await User.findByIdAndDelete(userId);

    // 🔥 REAL-TIME EMIT
    const io = req.app.get("io");
    if (io) {
      io.emit("userDeleted", userId);
    }

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Delete User Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// 🔹 Update role
exports.updateRole = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { role } = req.body;
    if (!["user", "freelancer"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    const user = await User.findByIdAndUpdate(userId, { role }, { new: true });
    
    // We also return a new token so that their role is updated in the JWT
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || "secret123",
      { expiresIn: "1d" }
    );
      
    res.json({ message: "Role updated", role: user.role, token });
  } catch (error) {
    console.error("Update Role Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};