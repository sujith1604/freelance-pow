const { verifyToken } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');
const User = require('../models/User');
const express = require('express');
const router = express.Router();
const { register, login, getAllUsers, getUserById, deleteUser, searchUsersAI } = require('../controllers/authController');

router.post('/register', register);
router.post('/login', login);
router.get('/users', getAllUsers);
router.get('/user/:id', getUserById);
router.delete('/user/:id', deleteUser);
router.post('/search-ai', searchUsersAI);
router.put('/user/:id/role', verifyToken, require('../controllers/authController').updateRole);

router.post(
  '/upload-profile-pic',
  verifyToken,
  upload.single('profilePic'),
  async (req, res) => {
    try {
      const userId = req.user.userId;

      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      const imagePath = `/uploads/${req.file.filename}`;

      const user = await User.findByIdAndUpdate(
        userId,
        { profilePic: imagePath },
        { new: true }
      );

      res.json({ message: 'Profile updated', image: imagePath, user });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Upload failed' });
    }
  }
);

module.exports = router;