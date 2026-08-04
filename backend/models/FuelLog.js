const mongoose = require('mongoose');

const FuelLogSchema = new mongoose.Schema({
  vehicle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: true
  },
  fuelQuantity: {
    type: Number,
    required: [true, 'Please add fuel quantity in liters']
  },
  fuelCost: {
    type: Number,
    required: [true, 'Please add fuel cost']
  },
  date: {
    type: Date,
    required: [true, 'Please add fuel log date']
  },
  mileage: {
    type: Number,
    required: [true, 'Please add mileage/odometer reading at fill-up']
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('FuelLog', FuelLogSchema);
