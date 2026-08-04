const mongoose = require('mongoose');

const DriverSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a driver name']
  },
  licenseNumber: {
    type: String,
    required: [true, 'Please add a license number'],
    unique: true,
    trim: true
  },
  licenseCategory: {
    type: String,
    required: [true, 'Please add license category'],
    enum: ['LMV-GV', 'MGV', 'HMV', 'TRANS', 'Trailer']
  },
  licenseExpiry: {
    type: Date,
    required: [true, 'Please add license expiry date']
  },
  phone: {
    type: String,
    required: [true, 'Please add a phone number']
  },
  email: {
    type: String,
    required: [true, 'Please add an email address'],
    unique: true
  },
  address: {
    type: String,
    required: [true, 'Please add an address']
  },
  emergencyContact: {
    type: String,
    required: [true, 'Please add an emergency contact']
  },
  safetyScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 100
  },
  experience: {
    type: Number,
    required: [true, 'Please add years of experience']
  },
  photoUrl: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    required: true,
    enum: ['Available', 'On Trip', 'Off Duty', 'Suspended'],
    default: 'Available'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Driver', DriverSchema);
