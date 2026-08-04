const express = require('express');
const router = express.Router();
const { getExpenses, createExpense, getVehicleOperationalCost } = require('../controllers/expenseController');
const { protect, authorize } = require('../middleware/auth');

router.route('/')
  .get(protect, getExpenses)
  .post(protect, authorize('Fleet Manager', 'Financial Analyst'), createExpense);

router.get('/operational-cost/:vehicleId', protect, getVehicleOperationalCost);

module.exports = router;
