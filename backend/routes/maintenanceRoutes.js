const express = require('express');
const router = express.Router();
const { getMaintenanceLogs, createMaintenance, completeMaintenance } = require('../controllers/maintenanceController');
const { protect, authorize } = require('../middleware/auth');

router.route('/')
  .get(protect, getMaintenanceLogs)
  .post(protect, authorize('Fleet Manager'), createMaintenance);

router.patch('/:id/complete', protect, authorize('Fleet Manager'), completeMaintenance);

module.exports = router;
