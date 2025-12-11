const mongoose = require('mongoose');

const entryLineSchema = new mongoose.Schema({
  accountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AccountingAccount',
    required: true
  },
  accountCode: String,
  accountName: String,
  type: {
    type: String,
    enum: ['debit', 'credit'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  }
}, { _id: true });

const accountingJournalEntrySchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  description: {
    type: String,
    required: true
  },
  entries: [entryLineSchema],
  totalDebits: {
    type: Number,
    required: true
  },
  totalCredits: {
    type: Number,
    required: true
  },
  relatedTransactionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AccountingTransaction'
  },
  relatedExpenseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AccountingExpense'
  },
  fiscalYear: Number,
  fiscalPeriod: String
}, {
  timestamps: true
});

// Validation: Debits must equal Credits (IFRS principle)
accountingJournalEntrySchema.pre('save', function(next) {
  const diff = Math.abs(this.totalDebits - this.totalCredits);
  if (diff > 0.01) {
    return next(new Error('Journal entry must balance: Debits must equal Credits'));
  }
  next();
});

// Indexes
accountingJournalEntrySchema.index({ date: -1 });
accountingJournalEntrySchema.index({ fiscalYear: 1, fiscalPeriod: 1 });

module.exports = mongoose.model('AccountingJournalEntry', accountingJournalEntrySchema);
