const mongoose = require('mongoose');

const exchangeRateSchema = new mongoose.Schema({
  USD_TO_UZS: {
    type: Number,
    required: true
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  source: {
    type: String,
    default: 'cbu.uz'
  },
  isSingleton: {
    type: Boolean,
    default: true,
    unique: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('ExchangeRate', exchangeRateSchema);
