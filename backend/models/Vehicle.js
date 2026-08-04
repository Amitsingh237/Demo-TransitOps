const mongoose = require('mongoose');

const VehicleSchema = new mongoose.Schema({
  registrationNumber: {
    type: String,
    required: [true, 'Please add a registration number'],
    unique: true,
    trim: true
  },
  name: {
    type: String,
    required: [true, 'Please add a vehicle name']
  },
  model: {
    type: String,
    required: [true, 'Please add a vehicle model']
  },
  type: {
    type: String,
    required: [true, 'Please add a vehicle type'],
    enum: ['Truck', 'Van', 'Box Truck', 'Flatbed', 'Semi-Truck', 'Refrigerated Truck']
  },
  capacity: {
    type: Number,
    required: [true, 'Please add capacity in kg']
  },
  currentOdometer: {
    type: Number,
    required: [true, 'Please add current odometer reading']
  },
  acquisitionCost: {
    type: Number,
    required: [true, 'Please add acquisition cost']
  },
  purchaseDate: {
    type: Date,
    required: [true, 'Please add purchase date']
  },
  insuranceExpiry: {
    type: Date,
    required: [true, 'Please add insurance expiry date']
  },
  fitnessExpiry: {
    type: Date,
    required: [true, 'Please add fitness certificate expiry date']
  },
  status: {
    type: String,
    required: true,
    enum: ['Available', 'On Trip', 'In Shop', 'Retired'],
    default: 'Available'
  },
  imageUrl: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Vehicle', VehicleSchema);
