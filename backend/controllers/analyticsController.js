const DataService = require('../services/dataService');

// @desc    Get dashboard KPIs
// @route   GET /api/analytics/kpis
// @access  Private
exports.getDashboardKPIs = async (req, res) => {
  try {
    // 1. Vehicles metrics
    const totalVehicles = await DataService.countDocuments('Vehicle');
    const activeVehicles = await DataService.countDocuments('Vehicle', { status: 'On Trip' });
    const availableVehicles = await DataService.countDocuments('Vehicle', { status: 'Available' });
    const maintenanceVehicles = await DataService.countDocuments('Vehicle', { status: 'In Shop' });
    const retiredVehicles = await DataService.countDocuments('Vehicle', { status: 'Retired' });

    // 2. Drivers metrics
    const totalDrivers = await DataService.countDocuments('Driver');
    const activeDrivers = await DataService.countDocuments('Driver', { status: 'On Trip' });
    const availableDrivers = await DataService.countDocuments('Driver', { status: 'Available' });
    const suspendedDrivers = await DataService.countDocuments('Driver', { status: 'Suspended' });
    const driversOnDuty = activeDrivers + availableDrivers;

    // 3. Trips metrics
    const activeTrips = await DataService.countDocuments('Trip', { status: 'Dispatched' });
    const pendingTrips = await DataService.countDocuments('Trip', { status: 'Draft' });
    const completedTrips = await DataService.countDocuments('Trip', { status: 'Completed' });

    // 4. Fleet Utilization % (Active / (Total active + available + in shop))
    const totalOperatingVehicles = activeVehicles + availableVehicles + maintenanceVehicles;
    const fleetUtilization = totalOperatingVehicles > 0 
      ? Math.round((activeVehicles / totalOperatingVehicles) * 100) 
      : 0;

    // 5. Cost aggregations
    const fuelLogs = await DataService.find('FuelLog');
    const totalFuelCost = fuelLogs.reduce((acc, log) => acc + log.fuelCost, 0);

    const generalExpenses = await DataService.find('Expense');
    const totalGeneralExpenseCost = generalExpenses.reduce((acc, exp) => acc + exp.cost, 0);

    const maintenances = await DataService.find('Maintenance');
    const totalMaintenanceCost = maintenances.reduce((acc, maint) => acc + maint.cost, 0);

    const totalCost = totalFuelCost + totalGeneralExpenseCost + totalMaintenanceCost;

    // Monthly expense filters (mock current month aggregation)
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const monthlyFuelCost = fuelLogs
      .filter(l => new Date(l.date).getMonth() === currentMonth && new Date(l.date).getFullYear() === currentYear)
      .reduce((acc, log) => acc + log.fuelCost, 0);

    const monthlyGeneralExpenseCost = generalExpenses
      .filter(e => new Date(e.date).getMonth() === currentMonth && new Date(e.date).getFullYear() === currentYear)
      .reduce((acc, exp) => acc + exp.cost, 0);

    const monthlyMaintenanceCost = maintenances
      .filter(m => new Date(m.date).getMonth() === currentMonth && new Date(m.date).getFullYear() === currentYear)
      .reduce((acc, maint) => acc + maint.cost, 0);

    const monthlyExpenses = monthlyFuelCost + monthlyGeneralExpenseCost + monthlyMaintenanceCost;

    // 6. Expected Revenue, Realized Revenue and Profit margins
    const trips = await DataService.find('Trip');
    const expectedRevenue = trips.reduce((acc, t) => acc + t.expectedRevenue, 0);
    const realizedRevenue = trips
      .filter(t => t.status === 'Completed')
      .reduce((acc, t) => acc + t.expectedRevenue, 0);

    const profit = realizedRevenue - totalCost;

    res.json({
      success: true,
      kpis: {
        vehicles: {
          total: totalVehicles,
          active: activeVehicles,
          available: availableVehicles,
          maintenance: maintenanceVehicles,
          retired: retiredVehicles,
          utilization: fleetUtilization
        },
        drivers: {
          total: totalDrivers,
          active: activeDrivers,
          available: availableDrivers,
          suspended: suspendedDrivers,
          onDuty: driversOnDuty
        },
        trips: {
          active: activeTrips,
          pending: pendingTrips,
          completed: completedTrips
        },
        costs: {
          total: totalCost,
          monthlyExpenses,
          fuelCost: totalFuelCost,
          maintenanceCost: totalMaintenanceCost,
          otherExpenses: totalGeneralExpenseCost
        },
        financials: {
          expectedRevenue,
          realizedRevenue,
          profit
        }
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to aggregate dashboard KPIs',
      error: err.message
    });
  }
};

// @desc    Get charts datasets
// @route   GET /api/analytics/charts
// @access  Private
exports.getChartsData = async (req, res) => {
  try {
    // 1. Vehicle Status distribution (Pie Chart)
    const activeVehicles = await DataService.countDocuments('Vehicle', { status: 'On Trip' });
    const availableVehicles = await DataService.countDocuments('Vehicle', { status: 'Available' });
    const maintenanceVehicles = await DataService.countDocuments('Vehicle', { status: 'In Shop' });
    const retiredVehicles = await DataService.countDocuments('Vehicle', { status: 'Retired' });

    const vehicleStatusData = [
      { name: 'On Trip', value: activeVehicles, color: '#f59e0b' },
      { name: 'Available', value: availableVehicles, color: '#10b981' },
      { name: 'In Shop', value: maintenanceVehicles, color: '#ef4444' },
      { name: 'Retired', value: retiredVehicles, color: '#6b7280' }
    ];

    // 2. 6-Month Expense Trends (Bar Chart)
    // Gather all logs
    const fuelLogs = await DataService.find('FuelLog');
    const expenses = await DataService.find('Expense');
    const maintenances = await DataService.find('Maintenance');

    const monthlyExpenseData = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Generate data for past 6 months
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const targetMonth = d.getMonth();
      const targetYear = d.getFullYear();

      const fuel = fuelLogs
        .filter(l => new Date(l.date).getMonth() === targetMonth && new Date(l.date).getFullYear() === targetYear)
        .reduce((acc, log) => acc + log.fuelCost, 0);

      const exp = expenses
        .filter(e => new Date(e.date).getMonth() === targetMonth && new Date(e.date).getFullYear() === targetYear)
        .reduce((acc, e) => acc + e.cost, 0);

      const maint = maintenances
        .filter(m => new Date(m.date).getMonth() === targetMonth && new Date(m.date).getFullYear() === targetYear)
        .reduce((acc, m) => acc + m.cost, 0);

      monthlyExpenseData.push({
        month: `${monthNames[targetMonth]} ${targetYear}`,
        Fuel: fuel,
        Maintenance: maint,
        Others: exp,
        Total: fuel + maint + exp
      });
    }

    // 3. 6-Month Fleet Utilization Trend (Line Chart)
    // Use simulated randomized utilization based on trip counts
    const trips = await DataService.find('Trip');
    const utilizationTrend = [];
    
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const targetMonth = d.getMonth();
      const targetYear = d.getFullYear();

      // Count trips in month
      const tripCount = trips.filter(t => new Date(t.tripDate).getMonth() === targetMonth && new Date(t.tripDate).getFullYear() === targetYear).length;
      
      // Calculate a pseudo utilization value: baseline 60% + tripCount factor (cap at 95%)
      const baseUtil = 60 + (tripCount * 5);
      const utilization = Math.min(Math.round(baseUtil), 95);

      utilizationTrend.push({
        month: `${monthNames[targetMonth]} ${targetYear}`,
        Utilization: utilization
      });
    }

    // 4. Top Cost Vehicles (ROI Breakdown)
    const vehicles = await DataService.find('Vehicle');
    const vehicleCostList = [];

    for (let v of vehicles) {
      const vehicleFuel = fuelLogs.filter(f => f.vehicle.toString() === v._id.toString()).reduce((acc, f) => acc + f.fuelCost, 0);
      const vehicleExp = expenses.filter(e => e.vehicle.toString() === v._id.toString()).reduce((acc, e) => acc + e.cost, 0);
      const vehicleMaint = maintenances.filter(m => m.vehicle.toString() === v._id.toString()).reduce((acc, m) => acc + m.cost, 0);
      const totalOpCost = vehicleFuel + vehicleExp + vehicleMaint;

      // Calculate revenue generated by this vehicle
      const vehicleTrips = trips.filter(t => t.vehicle.toString() === v._id.toString() && t.status === 'Completed');
      const revenue = vehicleTrips.reduce((acc, t) => acc + t.expectedRevenue, 0);

      vehicleCostList.push({
        id: v._id,
        name: v.name,
        regNumber: v.registrationNumber,
        fuel: vehicleFuel,
        maintenance: vehicleMaint,
        others: vehicleExp,
        totalCost: totalOpCost,
        revenue,
        roi: revenue - totalOpCost
      });
    }

    // Sort by cost descending and limit to top 5
    const topCostVehicles = [...vehicleCostList]
      .sort((a, b) => b.totalCost - a.totalCost)
      .slice(0, 5);

    res.json({
      success: true,
      vehicleStatusData,
      monthlyExpenseData,
      utilizationTrend,
      topCostVehicles,
      vehicleROI: vehicleCostList
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics datasets',
      error: err.message
    });
  }
};
