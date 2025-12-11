const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  author: {
    type: String,
    required: true
  },
  comment: {
    type: String,
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
    default: 5
  },
  date: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

const productSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Product title is required'],
    trim: true,
    minlength: 2,
    maxlength: 200
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: 0
  },
  currency: {
    type: String,
    enum: ['USD', 'UZS'],
    default: 'USD'
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Category is required']
  },
  categoryName: {
    type: String,
    required: true
  },
  image: {
    type: String,
    required: [true, 'Image URL is required']
  },
  quantity: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  shortDescription: {
    type: String,
    maxlength: 500
  },
  fullDescription: {
    type: String,
    maxlength: 2000
  },
  reviews: [reviewSchema],
  averageRating: {
    type: Number,
    default: 0
  },
  totalReviews: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ title: 'text', shortDescription: 'text' });
productSchema.index({ price: 1 });
productSchema.index({ quantity: 1 });

// Update rating stats before saving
productSchema.pre('save', function(next) {
  if (this.reviews && this.reviews.length > 0) {
    this.totalReviews = this.reviews.length;
    this.averageRating = this.reviews.reduce((sum, r) => sum + r.rating, 0) / this.reviews.length;
  }
  next();
});

module.exports = mongoose.model('Product', productSchema);
