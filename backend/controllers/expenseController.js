const DataService = require('../services/dataService');

// @desc    Get all general expenses
// @route   GET /api/expenses
// @access  Private
exports.getExpenses = async (req, res) => {
  try {
    const { vehicleId, type } = req.query;

    const query = {};

    if (vehicleId) {
      query.vehicle = vehicleId;
    }

    if (type && type !== 'All') {
      query.type = type;
    }

    const sort = { date: -1 };
    const populate = 'vehicle';

    const expenses = await DataService.find('Expense', query, { sort, populate });

    res.json({
      success: true,
      count: expenses.length,
      expenses
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve expenses',
      error: err.message
    });
  }
};

// @desc    Create new expense record
// @route   POST /api/expenses
// @access  Private (Financial Analyst / Fleet Manager)
exports.createExpense = async (req, res) => {
  try {
    const { vehicleId, type, cost, date, description } = req.body;

    const vehicle = await DataService.findById('Vehicle', vehicleId);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    // Save expense
    const expense = await DataService.create('Expense', {
      vehicle: vehicleId,
      type,
      cost: Number(cost),
      date: new Date(date),
      description
    });

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'ADD_EXPENSE',
      details: `Added ${type} expense ($${cost}) for vehicle: ${vehicle.registrationNumber}`
    });

    res.status(201).json({
      success: true,
      expense
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to log expense record',
      error: err.message
    });
  }
};

// @desc    Calculate total operational cost (Fuel + Expenses) for a vehicle
// @route   GET /api/expenses/operational-cost/:vehicleId
// @access  Private
exports.getVehicleOperationalCost = async (req, res) => {
  try {
    const vehicleId = req.params.vehicleId;

    const vehicle = await DataService.findById('Vehicle', vehicleId);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    // Fetch fuel costs
    const fuelLogs = await DataService.find('FuelLog', { vehicle: vehicleId });
    const fuelTotal = fuelLogs.reduce((acc, log) => acc + log.fuelCost, 0);

    // Fetch expense costs
    const expenses = await DataService.find('Expense', { vehicle: vehicleId });
    const expenseTotal = expenses.reduce((acc, exp) => acc + exp.cost, 0);

    // Fetch maintenance costs
    const maintenances = await DataService.find('Maintenance', { vehicle: vehicleId });
    const maintenanceTotal = maintenances.reduce((acc, maint) => acc + maint.cost, 0);

    const totalOperationalCost = fuelTotal + expenseTotal + maintenanceTotal;

    res.json({
      success: true,
      vehicle: {
        id: vehicle._id,
        registrationNumber: vehicle.registrationNumber,
        name: vehicle.name
      },
      costs: {
        fuel: fuelTotal,
        expenses: expenseTotal,
        maintenance: maintenanceTotal,
        total: totalOperationalCost
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to compute operational cost summary',
      error: err.message
    });
  }
};
