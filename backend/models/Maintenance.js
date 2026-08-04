const mongoose = require('mongoose');

const MaintenanceSchema = new mongoose.Schema({
  vehicle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: true
  },
  serviceType: {
    type: String,
    required: [true, 'Please add service type'],
    enum: ['Routine Service', 'Repair', 'Inspection', 'Bodywork', 'Tire Change', 'Engine Diagnostic']
  },
  description: {
    type: String,
    required: [true, 'Please add service description']
  },
  cost: {
    type: Number,
    required: [true, 'Please add service cost']
  },
  serviceCenter: {
    type: String,
    required: [true, 'Please add service center name']
  },
  date: {
    type: Date,
    required: [true, 'Please add service date']
  },
  status: {
    type: String,
    required: true,
    enum: ['Open', 'Completed'],
    default: 'Open'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Maintenance', MaintenanceSchema);
