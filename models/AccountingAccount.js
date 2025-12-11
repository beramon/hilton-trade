const mongoose = require('mongoose');

const accountingAccountSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['asset', 'liability', 'equity', 'revenue', 'expense'],
    required: true
  },
  subtype: {
    type: String,
    enum: ['current', 'noncurrent', 'capital', 'retained', 'operating'],
    required: true
  },
  balance: {
    type: Number,
    default: 0
  },
  currency: {
    type: String,
    enum: ['USD', 'UZS'],
    default: 'USD'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  description: String
}, {
  timestamps: true
});

// Indexes
accountingAccountSchema.index({ code: 1 });
accountingAccountSchema.index({ type: 1, subtype: 1 });

module.exports = mongoose.model('AccountingAccount', accountingAccountSchema);
