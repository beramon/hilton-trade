const mongoose = require('mongoose');

const accountingExpenseSchema = new mongoose.Schema({
  description: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    enum: ['USD', 'UZS'],
    default: 'USD'
  },
  category: {
    type: String,
    enum: ['cogs', 'salaries', 'rent', 'utilities', 'other'],
    required: true
  },
  date: {
    type: Date,
    default: Date.now
  },
  paymentMethod: String,
  journalEntryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AccountingJournalEntry'
  },
  fiscalYear: Number,
  fiscalPeriod: String
}, {
  timestamps: true
});

// Indexes
accountingExpenseSchema.index({ category: 1, date: -1 });
accountingExpenseSchema.index({ fiscalYear: 1, fiscalPeriod: 1 });

module.exports = mongoose.model('AccountingExpense', accountingExpenseSchema);
