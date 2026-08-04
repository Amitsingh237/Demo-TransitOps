const express = require('express');
const router = express.Router();
const { getTrips, createTrip, dispatchTrip, completeTrip, cancelTrip } = require('../controllers/tripController');
const { protect, authorize } = require('../middleware/auth');

router.route('/')
  .get(protect, getTrips)
  .post(protect, authorize('Fleet Manager', 'Dispatcher'), createTrip);

router.patch('/:id/dispatch', protect, authorize('Fleet Manager', 'Dispatcher'), dispatchTrip);
router.patch('/:id/complete', protect, authorize('Fleet Manager', 'Dispatcher'), completeTrip);
router.patch('/:id/cancel', protect, authorize('Fleet Manager', 'Dispatcher'), cancelTrip);

module.exports = router;
