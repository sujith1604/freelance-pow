const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

// Create app
const app = express();
const server = http.createServer(app);

// Middlewares
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log("REQ:", req.method, req.url);
  next();
});

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

// make io available globally
app.set("io", io);

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // 🔥 Client sends their userId on connect → join private room
  socket.on("joinRoom", (userId) => {
    socket.join(`user:${userId}`);
    console.log(`✅ Socket ${socket.id} joined room user:${userId}`);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

const adminRoutes = require('./src/routes/adminRoutes');
console.log("adminRoutes:", typeof adminRoutes);
app.use('/api/admin', adminRoutes);

// Routes
const authRoutes = require('./src/routes/authRoutes');
console.log("authRoutes:", typeof authRoutes);
app.use('/api/auth', authRoutes);

const workRoutes = require('./src/routes/workRoutes');
console.log("workRoutes:", typeof workRoutes);
app.use('/api/work', workRoutes);

const chatRoutes = require("./src/routes/chatRoutes");
console.log("chatRoutes:", typeof chatRoutes);
app.use("/api/chat", chatRoutes);

const reviewRoutes = require("./src/routes/reviewRoutes");
app.use("/api/reviews", reviewRoutes);

const gigRoutes = require("./src/routes/gigRoutes");
app.use("/api/gigs", gigRoutes);

const orderRoutes = require("./src/routes/orderRoutes");
app.use("/api/orders", orderRoutes);

const paymentRoutes = require("./src/routes/paymentRoutes");
app.use("/api/payment", paymentRoutes);

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

// Test route
app.get('/', (req, res) => {
  res.send('Backend running');
});

// Start server
server.listen(3001, () => {
  console.log('Server running on port 3001');
});