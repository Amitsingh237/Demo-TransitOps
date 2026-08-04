const express = require('express');
const router = express.Router();
const { getFuelLogs, createFuelLog } = require('../controllers/fuelController');
const { protect, authorize } = require('../middleware/auth');

router.route('/')
  .get(protect, getFuelLogs)
  .post(protect, authorize('Fleet Manager', 'Financial Analyst'), createFuelLog);

module.exports = router;
