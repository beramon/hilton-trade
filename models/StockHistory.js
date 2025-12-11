const mongoose = require('mongoose');

const stockHistorySchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productTitle: String,
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userEmail: String,
  type: {
    type: String,
    enum: ['add', 'remove', 'adjust', 'sale'],
    required: true
  },
  quantity: {
    type: Number,
    required: true
  },
  oldStock: {
    type: Number,
    required: true
  },
  newStock: {
    type: Number,
    required: true
  },
  reason: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// Indexes
stockHistorySchema.index({ productId: 1, createdAt: -1 });
stockHistorySchema.index({ userId: 1, createdAt: -1 });
stockHistorySchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('StockHistory', stockHistorySchema);
