const mongoose = require('mongoose');

const ExpenseSchema = new mongoose.Schema({
  vehicle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: true
  },
  type: {
    type: String,
    required: [true, 'Please add expense type'],
    enum: ['Repair', 'Insurance', 'Toll', 'Service', 'Other']
  },
  cost: {
    type: Number,
    required: [true, 'Please add expense cost']
  },
  date: {
    type: Date,
    required: [true, 'Please add expense date']
  },
  description: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Expense', ExpenseSchema);
