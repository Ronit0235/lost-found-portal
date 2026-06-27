const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
  },
  type: {
    type: String,
    enum: ['lost', 'found'],
    required: [true, 'Type is required'],
  },
  category: {
    type: String,
    enum: ['Electronics', 'Clothing', 'Accessories', 'Documents', 'Keys', 'Wallet', 'Bag', 'Pet', 'Other'],
    required: [true, 'Category is required'],
  },
  status: {
    type: String,
    enum: ['open', 'claimed', 'resolved'],
    default: 'open',
  },
  image: {
    type: String,
    default: '',
  },
  location: {
    name: { type: String, default: '' },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
  },
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  resolvedWith: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Claim',
    default: null,
  },
}, { timestamps: true });

itemSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Item', itemSchema);
