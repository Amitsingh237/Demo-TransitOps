const DataService = require('../services/dataService');

// @desc    Get all drivers
// @route   GET /api/drivers
// @access  Private
exports.getDrivers = async (req, res) => {
  try {
    const { search, status, sortBy, sortOrder, page = 1, limit = 10 } = req.query;

    const query = {};

    // 1. Search Query
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { name: searchRegex },
        { licenseNumber: searchRegex },
        { email: searchRegex },
        { phone: searchRegex }
      ];
    }

    // 2. Status Filter
    if (status && status !== 'All') {
      query.status = status;
    }

    // 3. Sort Configuration
    const sort = {};
    if (sortBy) {
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    } else {
      sort.createdAt = -1; // Default
    }

    // Pagination calculations
    const skip = (parseInt(page) - 1) * parseInt(limit);

    let drivers;
    let total;

    if (!global.useLocalMockDB) {
      const MongooseDriver = require('../models/Driver');
      let dbQuery = MongooseDriver.find(query).sort(sort);
      
      total = await MongooseDriver.countDocuments(query);
      
      if (limit !== 'all') {
        dbQuery = dbQuery.skip(skip).limit(parseInt(limit));
      }
      
      drivers = await dbQuery.exec();
    } else {
      const allDrivers = await DataService.find('Driver', query, { sort });
      total = allDrivers.length;
      
      if (limit !== 'all') {
        drivers = allDrivers.slice(skip, skip + parseInt(limit));
      } else {
        drivers = allDrivers;
      }
    }

    res.json({
      success: true,
      count: drivers.length,
      pagination: {
        total,
        page: parseInt(page),
        pages: limit === 'all' ? 1 : Math.ceil(total / parseInt(limit)),
        limit: limit === 'all' ? total : parseInt(limit)
      },
      drivers
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve drivers',
      error: err.message
    });
  }
};

// @desc    Get single driver by ID
// @route   GET /api/drivers/:id
// @access  Private
exports.getDriver = async (req, res) => {
  try {
    const driver = await DataService.findById('Driver', req.params.id);
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found'
      });
    }

    res.json({
      success: true,
      driver
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve driver details',
      error: err.message
    });
  }
};

// @desc    Create new driver
// @route   POST /api/drivers
// @access  Private (Fleet Manager / Safety Officer)
exports.createDriver = async (req, res) => {
  try {
    const { name, licenseNumber, licenseCategory, licenseExpiry, phone, email, address, emergencyContact, safetyScore, experience, status } = req.body;

    // Check unique license number
    const licExists = await DataService.findOne('Driver', { licenseNumber });
    if (licExists) {
      return res.status(400).json({
        success: false,
        message: `Driver with license number '${licenseNumber}' already exists`
      });
    }

    // Check unique email
    const emailExists = await DataService.findOne('Driver', { email });
    if (emailExists) {
      return res.status(400).json({
        success: false,
        message: `Driver with email '${email}' already exists`
      });
    }

    let photoUrl = '';
    if (req.file) {
      photoUrl = `/uploads/${req.file.filename}`;
    }

    const driver = await DataService.create('Driver', {
      name,
      licenseNumber,
      licenseCategory,
      licenseExpiry,
      phone,
      email,
      address,
      emergencyContact,
      safetyScore: safetyScore ? Number(safetyScore) : 100,
      experience: Number(experience),
      photoUrl,
      status: status || 'Available'
    });

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'CREATE_DRIVER',
      details: `Created driver profile: ${name} (${licenseNumber})`
    });

    res.status(201).json({
      success: true,
      driver
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to create driver',
      error: err.message
    });
  }
};

// @desc    Update driver
// @route   PUT /api/drivers/:id
// @access  Private (Fleet Manager / Safety Officer)
exports.updateDriver = async (req, res) => {
  try {
    let driver = await DataService.findById('Driver', req.params.id);
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found'
      });
    }

    const updateFields = { ...req.body };

    // If new photo is uploaded
    if (req.file) {
      updateFields.photoUrl = `/uploads/${req.file.filename}`;
    }

    // Enforce unique license category checks
    if (updateFields.licenseNumber && updateFields.licenseNumber !== driver.licenseNumber) {
      const licExists = await DataService.findOne('Driver', { licenseNumber: updateFields.licenseNumber });
      if (licExists) {
        return res.status(400).json({
          success: false,
          message: `Driver with license number '${updateFields.licenseNumber}' already exists`
        });
      }
    }

    if (updateFields.email && updateFields.email !== driver.email) {
      const emailExists = await DataService.findOne('Driver', { email: updateFields.email });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: `Driver with email '${updateFields.email}' already exists`
        });
      }
    }

    if (updateFields.safetyScore) updateFields.safetyScore = Number(updateFields.safetyScore);
    if (updateFields.experience) updateFields.experience = Number(updateFields.experience);

    driver = await DataService.findByIdAndUpdate('Driver', req.params.id, updateFields, { new: true });

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'UPDATE_DRIVER',
      details: `Updated driver details for license: ${driver.licenseNumber}`
    });

    res.json({
      success: true,
      driver
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to update driver details',
      error: err.message
    });
  }
};

// @desc    Delete driver
// @route   DELETE /api/drivers/:id
// @access  Private (Fleet Manager / Safety Officer)
exports.deleteDriver = async (req, res) => {
  try {
    const driver = await DataService.findById('Driver', req.params.id);
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found'
      });
    }

    await DataService.findByIdAndDelete('Driver', req.params.id);

    // Write audit log
    await DataService.create('AuditLog', {
      userId: req.user._id,
      userName: req.user.name,
      action: 'DELETE_DRIVER',
      details: `Deleted driver profile: ${driver.name} (${driver.licenseNumber})`
    });

    res.json({
      success: true,
      message: 'Driver deleted successfully'
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete driver',
      error: err.message
    });
  }
};
