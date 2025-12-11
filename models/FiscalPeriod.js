const mongoose = require('mongoose');

const fiscalPeriodSchema = new mongoose.Schema({
  currentYear: {
    type: Number,
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  isSingleton: {
    type: Boolean,
    default: true,
    unique: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('FiscalPeriod', fiscalPeriodSchema);
