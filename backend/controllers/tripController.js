const DataService = require('../services/dataService');

// @desc    Get all trips
// @route   GET /api/trips
// @access  Private
exports.getTrips = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;

    const query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Sort trips by date desc
    const sort = { tripDate: -1 };
    const populate = ['vehicle', 'driver'];

    let trips;
    let total;

    if (!global.useLocalMockDB) {
      const MongooseTrip = require('../models/Trip');
      let dbQuery = MongooseTrip.find(query).sort(sort).populate(populate);
      
      total = await MongooseTrip.countDocuments(query);
      
      if (limit !== 'all') {
        dbQuery = dbQuery.skip(skip).limit(parseInt(limit));
      }
      
      trips = await dbQuery.exec();
    } else {
      const allTrips = await DataService.find('Trip', query, { sort, populate });
      total = allTrips.length;
      
      if (limit !== 'all') {
        trips = allTrips.slice(skip, skip + parseInt(limit));
      } else {
        trips = allTrips;
      }
    }

    // Filter by search (source or destination name matching regex)
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      trips = trips.filter(trip => 
        searchRegex.test(trip.source) || 
        searchRegex.test(trip.destination) ||
        (trip.vehicle && searchRegex.test(trip.vehicle.name)) ||
        (trip.driver && searchRegex.test(trip.driver.name))
      );
      total = trips.length;
    }

    res.json({
      success: true,
      count: trips.length,
      pagination: {
        total,
        page: parseInt(page),
        pages: limit === 'all' ? 1 : Math.ceil(total / parseInt(limit)),
        limit: limit === 'all' ? total : parseInt(limit)
      },
      trips
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve trips',
      error: err.message
    });
  }
};

// @desc    Create new trip
// @route   POST /api/trips
// @access  Private (Dispatcher / Fleet Manager)
exports.createTrip = async (req, res) => {
  try {
    const { source, destination, vehicleId, driverId, cargoWeight, distance, expectedRevenue, tripDate, status } = req.body;

    // 1. Fetch Vehicle and Driver details
    const vehicle = await DataService.findById('Vehicle', vehicleId);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }

    const driver = await DataService.findById('Driver', driverId);
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    // 2. Validate Vehicle capacity bounds
    if (Number(cargoWeight) > vehicle.capacity) {
      return res.status(400).json({
        success: false,
        message: `Cargo weight (${cargoWeight} kg) exceeds vehicle's maximum load capacity (${vehicle.capacity} kg)`
      });
    }

    // 3. Validate Vehicle status logic
    if (vehicle.status === 'Retired') {
      return res.status(400).json({
        success: false,
        message: 'Cannot allocate vehicle. This vehicle has been retired from the active fleet'
      });
    }

    if (vehicle.status === 'In Shop') {
      return res.status(400).json({
        success: false,
        message: 'Cannot allocate vehicle. This vehicle is currently in maintenance'
      });
    }

    // 4. Validate Driver license expiration
    const licenseExpDate = new Date(driver.licenseExpiry);
    const currentDate = new Date();
    if (licenseExpDate < currentDate) {
      return res.status(400).json({
        success: false,
        message: `Cannot allocate driver. Driver's commercial license has expired on ${licenseExpDate.toLocaleDateString()}`
      });
    }

    if (driver.status === 'Suspended') {
      return res.status(400).json({
        success: false,
        message: 'Cannot allocate driver. Driver is currently suspended'
      });
    }

    const finalStatus = status || 'Draft';

    // 5. If dispatching immediately, run double booking availability checks
    if (finalStatus === 'Dispatched') {
      if (vehicle.status === 'On Trip') {
        return res.status(400).json({ success: false, message: 'Vehicle is already dispatched on another trip' });
      }
      if (driver.status === 'On Trip') {
        return res.status(400).json({ success: false, message: 'Driver is already dispatched on another trip' });
      }
      if (driver.status === 'Off Duty') {
        return res.status(400).json({ success: false, message: 'Driver is off duty and cannot be dispatched' });
      }
    }

    // 6. Create the trip record
    const trip = await DataService.create('Trip', {
      source,
      destination,
      vehicle: vehicleId,
      driver: driverId,
      cargoWeight: Number(cargoWeight),
      distance: Number(distance),
      expectedRevenue: Number(expectedRevenue),
      tripDate: new Date(tripDate),
      status: finalStatus,
      timeline: [
        {
          status: 'Draft',
          timestamp: new Date(),
          updatedBy: req.user.name
        }
      ]
    });

    // 7. Perform status changes if dispatched
    if (finalStatus === 'Dispatched') {
      await DataService.findByIdAndUpdate('Vehicle', vehicleId, { status: 'On Trip' });
      await DataService.findByIdAndUpdate('Driver', driverId, { status: 'On Trip' });
      
      // Update timeline
      const updatedTimeline = [...trip.timeline, { status: 'Dispatched', timestamp: new Date(), updatedBy: req.user.name }];
      await DataService.findByIdAndUpdate('Trip', trip._id, { timeline: updatedTimeline });
    }

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'CREATE_TRIP',
      details: `Created trip from ${source} to ${destination}. Initial Status: ${finalStatus}`
    });

    res.status(201).json({
      success: true,
      trip
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to create trip',
      error: err.message
    });
  }
};

// @desc    Dispatch an existing trip
// @route   PATCH /api/trips/:id/dispatch
// @access  Private (Dispatcher / Fleet Manager)
exports.dispatchTrip = async (req, res) => {
  try {
    const trip = await DataService.findById('Trip', req.params.id);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    if (trip.status !== 'Draft') {
      return res.status(400).json({ success: false, message: `Cannot dispatch a trip that is in '${trip.status}' status` });
    }

    const vehicle = await DataService.findById('Vehicle', trip.vehicle);
    const driver = await DataService.findById('Driver', trip.driver);

    // Business checks
    if (vehicle.status !== 'Available') {
      return res.status(400).json({ success: false, message: `Vehicle is currently unavailable (Status: ${vehicle.status})` });
    }
    if (driver.status !== 'Available') {
      return res.status(400).json({ success: false, message: `Driver is currently unavailable (Status: ${driver.status})` });
    }

    // Update statuses
    await DataService.findByIdAndUpdate('Vehicle', vehicle._id, { status: 'On Trip' });
    await DataService.findByIdAndUpdate('Driver', driver._id, { status: 'On Trip' });

    // Update trip timeline & status
    const newTimeline = [...(trip.timeline || []), { status: 'Dispatched', timestamp: new Date(), updatedBy: req.user.name }];
    const updatedTrip = await DataService.findByIdAndUpdate('Trip', trip._id, {
      status: 'Dispatched',
      timeline: newTimeline
    }, { new: true });

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'DISPATCH_TRIP',
      details: `Dispatched trip #${trip._id.toString().substring(18)} (${trip.source} -> ${trip.destination})`
    });

    res.json({
      success: true,
      trip: updatedTrip
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to dispatch trip',
      error: err.message
    });
  }
};

// @desc    Complete a dispatched trip
// @route   PATCH /api/trips/:id/complete
// @access  Private (Dispatcher / Fleet Manager)
exports.completeTrip = async (req, res) => {
  try {
    const trip = await DataService.findById('Trip', req.params.id);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    if (trip.status !== 'Dispatched') {
      return res.status(400).json({ success: false, message: `Cannot complete a trip that is in '${trip.status}' status` });
    }

    // Revert vehicle and driver statuses to Available
    await DataService.findByIdAndUpdate('Vehicle', trip.vehicle, { status: 'Available' });
    await DataService.findByIdAndUpdate('Driver', trip.driver, { status: 'Available' });

    // Add completion entry
    const newTimeline = [...(trip.timeline || []), { status: 'Completed', timestamp: new Date(), updatedBy: req.user.name }];
    const updatedTrip = await DataService.findByIdAndUpdate('Trip', trip._id, {
      status: 'Completed',
      timeline: newTimeline
    }, { new: true });

    // Generate System Notification
    await DataService.create('Notification', {
      type: 'Trip Completed',
      title: 'Trip Completed Successfully',
      message: `Trip from ${trip.source} to ${trip.destination} has been completed.`
    });

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'COMPLETE_TRIP',
      details: `Completed trip #${trip._id.toString().substring(18)} (${trip.source} -> ${trip.destination})`
    });

    res.json({
      success: true,
      trip: updatedTrip
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to complete trip',
      error: err.message
    });
  }
};

// @desc    Cancel a draft or dispatched trip
// @route   PATCH /api/trips/:id/cancel
// @access  Private (Dispatcher / Fleet Manager)
exports.cancelTrip = async (req, res) => {
  try {
    const trip = await DataService.findById('Trip', req.params.id);
    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    if (trip.status === 'Completed' || trip.status === 'Cancelled') {
      return res.status(400).json({ success: false, message: `Cannot cancel a trip that is already completed or cancelled` });
    }

    // If it was already dispatched, free up driver and vehicle
    if (trip.status === 'Dispatched') {
      await DataService.findByIdAndUpdate('Vehicle', trip.vehicle, { status: 'Available' });
      await DataService.findByIdAndUpdate('Driver', trip.driver, { status: 'Available' });
    }

    const newTimeline = [...(trip.timeline || []), { status: 'Cancelled', timestamp: new Date(), updatedBy: req.user.name }];
    const updatedTrip = await DataService.findByIdAndUpdate('Trip', trip._id, {
      status: 'Cancelled',
      timeline: newTimeline
    }, { new: true });

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'CANCEL_TRIP',
      details: `Cancelled trip #${trip._id.toString().substring(18)} (${trip.source} -> ${trip.destination})`
    });

    res.json({
      success: true,
      trip: updatedTrip
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to cancel trip',
      error: err.message
    });
  }
};
