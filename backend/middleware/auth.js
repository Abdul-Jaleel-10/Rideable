const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Driver = require('../models/Driver');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

const authorizeRoles = (...roles) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Authentication required' });
      }

      const user = await User.findOne({ id: req.user.id }).lean();
      if (!user || !roles.includes(user.role)) {
        return res.status(403).json({ success: false, message: 'Insufficient permissions' });
      }

      next();
    } catch (error) {
      console.error('Authorization error:', error);
      res.status(500).json({ success: false, message: 'Authorization check failed' });
    }
  };
};

const isDriver = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const driver = await Driver.findOne({ userId: req.user.id }).lean();
    if (!driver) {
      return res.status(403).json({ success: false, message: 'Driver profile required' });
    }

    req.driver = driver;
    next();
  } catch (error) {
    console.error('Driver middleware error:', error);
    res.status(500).json({ success: false, message: 'Driver verification failed' });
  }
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  isDriver,
};
