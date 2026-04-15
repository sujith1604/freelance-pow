const Message = require("../models/Message");

// 🔹 Send a message (POST /api/chat/:receiverId)
exports.sendMessage = async (req, res) => {
  try {
    const senderId   = req.user.userId;          // from verifyToken middleware
    const receiverId = req.params.receiverId;
    const { text }   = req.body;

    if (String(senderId) === String(receiverId)) {
      return res.status(400).json({ message: "You cannot message yourself" });
    }

    if (!text?.trim()) {
      return res.status(400).json({ message: "Message cannot be empty" });
    }

    const newMessage = await Message.create({ senderId, receiverId, text });

    // 🔥 Emit ONLY to the receiver's private room
    const io = req.app.get("io");
    if (io) {
      io.to(`user:${receiverId}`).emit("newMessage", newMessage);
    }

    res.json(newMessage);
  } catch (err) {
    console.error("sendMessage error:", err);
    res.status(500).json({ error: err.message });
  }
};

// 🔹 Get chat history between logged-in user and another (GET /api/chat/:otherUserId)
exports.getMessages = async (req, res) => {
  try {
    const myId    = req.user.userId;
    const otherId = req.params.otherId;

    if (String(myId) === String(otherId)) {
      return res.status(400).json({ message: "You cannot open a chat with yourself" });
    }

    const messages = await Message.find({
      $or: [
        { senderId: myId,    receiverId: otherId },
        { senderId: otherId, receiverId: myId    },
      ],
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    console.error("getMessages error:", err);
    res.status(500).json({ error: err.message });
  }
};
