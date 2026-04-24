const express = require('express');
const router = express.Router();
const { detectImage } = require('../controllers/detectController');
const upload = require('../middleware/uploadMiddleware');
const { protect } = require('../middleware/authMiddleware');

// Optional auth - works for both logged-in and guest users
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer')) {
    return protect(req, res, next);
  }
  next();
};

router.post('/image', optionalAuth, upload.single('image'), detectImage);

module.exports = router;
