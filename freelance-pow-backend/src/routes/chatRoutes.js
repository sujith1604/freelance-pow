const express = require("express");
const router  = express.Router();
const { verifyToken } = require("../middleware/authMiddleware");
const { sendMessage, getMessages } = require("../controllers/chatController");

// All chat routes require auth
router.post("/:receiverId",  verifyToken, sendMessage);   // POST  /api/chat/:receiverId
router.get("/:otherId",      verifyToken, getMessages);   // GET   /api/chat/:otherId

module.exports = router;