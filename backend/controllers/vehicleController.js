const DataService = require('../services/dataService');

// @desc    Get all vehicles (with filters, search, sorting, pagination)
// @route   GET /api/vehicles
// @access  Private
exports.getVehicles = async (req, res) => {
  try {
    const { search, status, type, sortBy, sortOrder, page = 1, limit = 10 } = req.query;

    const query = {};

    // 1. Search Query
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { registrationNumber: searchRegex },
        { name: searchRegex },
        { model: searchRegex }
      ];
    }

    // 2. Status Filter
    if (status && status !== 'All') {
      query.status = status;
    }

    // 3. Type Filter
    if (type && type !== 'All') {
      query.type = type;
    }

    // 4. Sort Configuration
    const sort = {};
    if (sortBy) {
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    } else {
      sort.createdAt = -1; // Default
    }

    // Pagination calculations
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Mongoose supports pagination directly in query chain
    // For mock DB we handle it in DataService or local slice
    let vehicles;
    let total;

    if (!global.useLocalMockDB) {
      const MongooseVehicle = require('../models/Vehicle');
      let dbQuery = MongooseVehicle.find(query).sort(sort);
      
      total = await MongooseVehicle.countDocuments(query);
      
      if (limit !== 'all') {
        dbQuery = dbQuery.skip(skip).limit(parseInt(limit));
      }
      
      vehicles = await dbQuery.exec();
    } else {
      const allVehicles = await DataService.find('Vehicle', query, { sort });
      total = allVehicles.length;
      
      if (limit !== 'all') {
        vehicles = allVehicles.slice(skip, skip + parseInt(limit));
      } else {
        vehicles = allVehicles;
      }
    }

    res.json({
      success: true,
      count: vehicles.length,
      pagination: {
        total,
        page: parseInt(page),
        pages: limit === 'all' ? 1 : Math.ceil(total / parseInt(limit)),
        limit: limit === 'all' ? total : parseInt(limit)
      },
      vehicles
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve vehicles',
      error: err.message
    });
  }
};

// @desc    Get single vehicle by ID
// @route   GET /api/vehicles/:id
// @access  Private
exports.getVehicle = async (req, res) => {
  try {
    const vehicle = await DataService.findById('Vehicle', req.params.id);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    res.json({
      success: true,
      vehicle
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve vehicle details',
      error: err.message
    });
  }
};

// @desc    Create new vehicle
// @route   POST /api/vehicles
// @access  Private (Fleet Manager)
exports.createVehicle = async (req, res) => {
  try {
    const { registrationNumber, name, model, type, capacity, currentOdometer, acquisitionCost, purchaseDate, insuranceExpiry, fitnessExpiry, status } = req.body;

    // Check unique registration number
    const regExists = await DataService.findOne('Vehicle', { registrationNumber });
    if (regExists) {
      return res.status(400).json({
        success: false,
        message: `Vehicle with registration number '${registrationNumber}' already exists`
      });
    }

    let imageUrl = '';
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    }

    const vehicle = await DataService.create('Vehicle', {
      registrationNumber,
      name,
      model,
      type,
      capacity: Number(capacity),
      currentOdometer: Number(currentOdometer),
      acquisitionCost: Number(acquisitionCost),
      purchaseDate,
      insuranceExpiry,
      fitnessExpiry,
      status: status || 'Available',
      imageUrl
    });

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'CREATE_VEHICLE',
      details: `Created vehicle ${name} (${registrationNumber})`
    });

    res.status(201).json({
      success: true,
      vehicle
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to create vehicle',
      error: err.message
    });
  }
};

// @desc    Update vehicle
// @route   PUT /api/vehicles/:id
// @access  Private (Fleet Manager)
exports.updateVehicle = async (req, res) => {
  try {
    let vehicle = await DataService.findById('Vehicle', req.params.id);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    const updateFields = { ...req.body };

    // If new image is uploaded
    if (req.file) {
      updateFields.imageUrl = `/uploads/${req.file.filename}`;
    }

    // Enforce unique registration number on edit
    if (updateFields.registrationNumber && updateFields.registrationNumber !== vehicle.registrationNumber) {
      const regExists = await DataService.findOne('Vehicle', { registrationNumber: updateFields.registrationNumber });
      if (regExists) {
        return res.status(400).json({
          success: false,
          message: `Vehicle with registration number '${updateFields.registrationNumber}' already exists`
        });
      }
    }

    // Standard field formatting
    if (updateFields.capacity) updateFields.capacity = Number(updateFields.capacity);
    if (updateFields.currentOdometer) updateFields.currentOdometer = Number(updateFields.currentOdometer);
    if (updateFields.acquisitionCost) updateFields.acquisitionCost = Number(updateFields.acquisitionCost);

    vehicle = await DataService.findByIdAndUpdate('Vehicle', req.params.id, updateFields, { new: true });

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'UPDATE_VEHICLE',
      details: `Updated vehicle details for registration number: ${vehicle.registrationNumber}`
    });

    res.json({
      success: true,
      vehicle
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to update vehicle details',
      error: err.message
    });
  }
};

// @desc    Delete vehicle
// @route   DELETE /api/vehicles/:id
// @access  Private (Fleet Manager)
exports.deleteVehicle = async (req, res) => {
  try {
    const vehicle = await DataService.findById('Vehicle', req.params.id);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    await DataService.findByIdAndDelete('Vehicle', req.params.id);

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'DELETE_VEHICLE',
      details: `Deleted vehicle: ${vehicle.name} (${vehicle.registrationNumber})`
    });

    res.json({
      success: true,
      message: 'Vehicle deleted successfully'
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete vehicle',
      error: err.message
    });
  }
};
