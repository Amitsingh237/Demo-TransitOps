const mongoose = require('mongoose');

const TripSchema = new mongoose.Schema({
  source: {
    type: String,
    required: [true, 'Please add source location']
  },
  destination: {
    type: String,
    required: [true, 'Please add destination location']
  },
  vehicle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: true
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Driver',
    required: true
  },
  cargoWeight: {
    type: Number,
    required: [true, 'Please add cargo weight in kg']
  },
  distance: {
    type: Number,
    required: [true, 'Please add distance in km']
  },
  expectedRevenue: {
    type: Number,
    required: [true, 'Please add expected revenue']
  },
  tripDate: {
    type: Date,
    required: [true, 'Please add trip date']
  },
  status: {
    type: String,
    required: true,
    enum: ['Draft', 'Dispatched', 'Completed', 'Cancelled'],
    default: 'Draft'
  },
  timeline: [
    {
      status: {
        type: String,
        required: true
      },
      timestamp: {
        type: Date,
        default: Date.now
      },
      updatedBy: {
        type: String,
        default: 'System'
      }
    }
  ]
}, {
  timestamps: true
});

module.exports = mongoose.model('Trip', TripSchema);
