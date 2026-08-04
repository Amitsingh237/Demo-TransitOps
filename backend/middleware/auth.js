const jwt = require('jsonwebtoken');
const DataService = require('../services/dataService');

// Protect routes - Verify JWT Token
exports.protect = async (req, res, next) => {
  let token;

  // Check if authorization header exists and starts with Bearer
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Make sure token exists
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this resource'
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'transitops_secret');

    // Get user from DB
    req.user = await DataService.findById('User', decoded.id);

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User associated with this token no longer exists'
      });
    }

    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Token verification failed'
    });
  }
};

// Grant access to specific roles (RBAC)
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user?.role || 'Guest'}' is not authorized to access this route`
      });
    }
    next();
  };
};
