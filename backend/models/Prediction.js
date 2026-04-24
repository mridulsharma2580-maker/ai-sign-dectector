const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    imageUrl: { type: String, default: '' },
    detectedLabel: { type: String, required: true },
    confidence: { type: Number, required: true },
    annotatedImage: { type: String, default: '' }, // base64 or URL
    source: { type: String, enum: ['upload', 'live'], default: 'upload' },
    feedback: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Prediction', predictionSchema);
