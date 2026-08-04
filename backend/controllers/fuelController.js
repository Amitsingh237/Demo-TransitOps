const DataService = require('../services/dataService');

// @desc    Get all fuel logs
// @route   GET /api/fuel
// @access  Private
exports.getFuelLogs = async (req, res) => {
  try {
    const { vehicleId } = req.query;

    const query = {};
    if (vehicleId) {
      query.vehicle = vehicleId;
    }

    const sort = { date: -1 };
    const populate = 'vehicle';

    const logs = await DataService.find('FuelLog', query, { sort, populate });

    res.json({
      success: true,
      count: logs.length,
      logs
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve fuel logs',
      error: err.message
    });
  }
};

// @desc    Create new fuel log entry
// @route   POST /api/fuel
// @access  Private (Fleet Manager / Financial Analyst)
exports.createFuelLog = async (req, res) => {
  try {
    const { vehicleId, fuelQuantity, fuelCost, date, mileage } = req.body;

    const vehicle = await DataService.findById('Vehicle', vehicleId);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    // Save fuel log
    const log = await DataService.create('FuelLog', {
      vehicle: vehicleId,
      fuelQuantity: Number(fuelQuantity),
      fuelCost: Number(fuelCost),
      date: new Date(date),
      mileage: Number(mileage)
    });

    // Update vehicle odometer if the log mileage is higher than current odometer
    if (Number(mileage) > vehicle.currentOdometer) {
      await DataService.findByIdAndUpdate('Vehicle', vehicleId, {
        currentOdometer: Number(mileage)
      });
    }

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'ADD_FUEL_LOG',
      details: `Added fuel log of ${fuelQuantity}L ($${fuelCost}) at odometer ${mileage} for vehicle: ${vehicle.registrationNumber}`
    });

    res.status(201).json({
      success: true,
      log
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to log fuel refill',
      error: err.message
    });
  }
};
