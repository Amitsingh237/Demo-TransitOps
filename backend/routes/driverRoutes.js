const express = require('express');
const router = express.Router();
const { getDrivers, getDriver, createDriver, updateDriver, deleteDriver } = require('../controllers/driverController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.route('/')
  .get(protect, getDrivers)
  .post(protect, authorize('Fleet Manager', 'Safety Officer'), upload.single('photo'), createDriver);

router.route('/:id')
  .get(protect, getDriver)
  .put(protect, authorize('Fleet Manager', 'Safety Officer'), upload.single('photo'), updateDriver)
  .delete(protect, authorize('Fleet Manager', 'Safety Officer'), deleteDriver);

module.exports = router;
