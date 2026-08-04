const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const DataService = require('../services/dataService');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public (Can be restricted in production, open for seed setup/setup)
exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Check if user already exists
    const userExists = await DataService.findOne('User', { email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email address already exists'
      });
    }

    // Encrypt password explicitly for both mongoose and mock db support
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await DataService.create('User', {
      name,
      email,
      password: hashedPassword,
      role: role || 'Dispatcher'
    });

    // Create token
    const token = generateToken(user);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Server error during user registration',
      error: err.message
    });
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an email and password'
      });
    }

    // Check for user
    // Since password has `select: false` in Mongoose, if using MongoDB we need to select it.
    // If using local mock DB, it is already returned. We handle both cases safely.
    let user;
    if (!global.useLocalMockDB) {
      const MongooseUser = require('../models/User');
      user = await MongooseUser.findOne({ email }).select('+password');
    } else {
      user = await DataService.findOne('User', { email });
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if password matches
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // If remember me is checked, we can update DB
    if (rememberMe !== undefined) {
      await DataService.findByIdAndUpdate('User', user._id, { rememberMe });
    }

    // Create token
    const token = generateToken(user);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        rememberMe: user.rememberMe
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: err.message
    });
  }
};

// @desc    Get current logged in user details
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await DataService.findById('User', req.user._id);
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Server error retrieving profile details',
      error: err.message
    });
  }
};

// Helper to generate token
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role, name: user.name },
    process.env.JWT_SECRET || 'transitops_secret',
    { expiresIn: process.env.JWT_EXPIRE || '30d' }
  );
};
