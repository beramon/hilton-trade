const mongoose = require('mongoose');

const transactionItemSchema = new mongoose.Schema({
  productId: mongoose.Schema.Types.ObjectId,
  productName: String,
  quantity: Number,
  price: Number
}, { _id: false });

const accountingTransactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['sale', 'purchase', 'refund'],
    required: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  customerEmail: String,
  items: [transactionItemSchema],
  totalAmount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    enum: ['USD', 'UZS'],
    default: 'USD'
  },
  paymentMethod: String,
  date: {
    type: Date,
    default: Date.now
  },
  recognitionStatus: {
    type: String,
    enum: ['recognized', 'deferred', 'partial'],
    default: 'recognized'
  },
  fiscalYear: Number,
  fiscalPeriod: String
}, {
  timestamps: true
});

// Indexes
accountingTransactionSchema.index({ type: 1, date: -1 });
accountingTransactionSchema.index({ orderId: 1 });
accountingTransactionSchema.index({ fiscalYear: 1, fiscalPeriod: 1 });

module.exports = mongoose.model('AccountingTransaction', accountingTransactionSchema);
