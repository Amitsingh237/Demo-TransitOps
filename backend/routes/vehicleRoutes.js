const express = require('express');
const router = express.Router();
const { getVehicles, getVehicle, createVehicle, updateVehicle, deleteVehicle } = require('../controllers/vehicleController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.route('/')
  .get(protect, getVehicles)
  .post(protect, authorize('Fleet Manager'), upload.single('image'), createVehicle);

router.route('/:id')
  .get(protect, getVehicle)
  .put(protect, authorize('Fleet Manager'), upload.single('image'), updateVehicle)
  .delete(protect, authorize('Fleet Manager'), deleteVehicle);

module.exports = router;
