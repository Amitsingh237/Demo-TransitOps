const DataService = require('../services/dataService');

// @desc    Get all maintenance logs
// @route   GET /api/maintenance
// @access  Private
exports.getMaintenanceLogs = async (req, res) => {
  try {
    const { vehicleId, status } = req.query;

    const query = {};

    if (vehicleId) {
      query.vehicle = vehicleId;
    }

    if (status && status !== 'All') {
      query.status = status;
    }

    const sort = { date: -1 };
    const populate = 'vehicle';

    const logs = await DataService.find('Maintenance', query, { sort, populate });

    res.json({
      success: true,
      count: logs.length,
      logs
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve maintenance logs',
      error: err.message
    });
  }
};

// @desc    Create new maintenance record
// @route   POST /api/maintenance
// @access  Private (Fleet Manager)
exports.createMaintenance = async (req, res) => {
  try {
    const { vehicleId, serviceType, description, cost, serviceCenter, date, status } = req.body;

    // Check if vehicle exists
    const vehicle = await DataService.findById('Vehicle', vehicleId);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    const finalStatus = status || 'Open';

    // Save record
    const log = await DataService.create('Maintenance', {
      vehicle: vehicleId,
      serviceType,
      description,
      cost: Number(cost),
      serviceCenter,
      date: new Date(date),
      status: finalStatus
    });

    // Business Rule: vehicle automatically becomes "In Shop" if status is Open
    if (finalStatus === 'Open') {
      await DataService.findByIdAndUpdate('Vehicle', vehicleId, { status: 'In Shop' });
    }

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'CREATE_MAINTENANCE',
      details: `Scheduled maintenance (${serviceType}) for vehicle: ${vehicle.registrationNumber}. Status: ${finalStatus}`
    });

    res.status(201).json({
      success: true,
      log
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to log maintenance',
      error: err.message
    });
  }
};

// @desc    Complete / Close maintenance service
// @route   PATCH /api/maintenance/:id/complete
// @access  Private (Fleet Manager)
exports.completeMaintenance = async (req, res) => {
  try {
    const log = await DataService.findById('Maintenance', req.params.id);
    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance record not found'
      });
    }

    if (log.status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Maintenance is already completed'
      });
    }

    // Complete the log
    const updatedLog = await DataService.findByIdAndUpdate('Maintenance', req.params.id, {
      status: 'Completed'
    }, { new: true });

    // Business Rule: Restore vehicle status to Available
    await DataService.findByIdAndUpdate('Vehicle', log.vehicle, { status: 'Available' });

    // Fetch vehicle details for audit logs
    const vehicle = await DataService.findById('Vehicle', log.vehicle);

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'COMPLETE_MAINTENANCE',
      details: `Completed maintenance record #${log._id.toString().substring(18)} for vehicle: ${vehicle?.registrationNumber || 'N/A'}`
    });

    res.json({
      success: true,
      log: updatedLog
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to complete maintenance record',
      error: err.message
    });
  }
};
