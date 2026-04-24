const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const Prediction = require('../models/Prediction');

// POST /api/detect/image
const detectImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No image uploaded' });

    const filePath = req.file.path;
    const imageUrl = `/uploads/${req.file.filename}`;

    // Forward image to Python ML service
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath), { filename: req.file.originalname });

    let mlResult;
    try {
      const mlResponse = await axios.post(
        `${process.env.ML_SERVICE_URL}/predict`,
        form,
        { headers: form.getHeaders(), timeout: 30000 }
      );
      mlResult = mlResponse.data;
    } catch (mlErr) {
      // Fallback mock result if ML service is down
      mlResult = {
        label: 'Service Unavailable',
        confidence: 0,
        annotatedImage: null,
      };
    }

    // Save prediction to MongoDB
    const prediction = await Prediction.create({
      userId: req.user ? req.user._id : null,
      imageUrl,
      detectedLabel: mlResult.label,
      confidence: mlResult.confidence,
      annotatedImage: mlResult.annotatedImage || '',
      source: 'upload',
    });

    res.json({
      success: true,
      prediction: {
        id: prediction._id,
        label: prediction.detectedLabel,
        confidence: prediction.confidence,
        annotatedImage: prediction.annotatedImage,
        imageUrl: prediction.imageUrl,
        createdAt: prediction.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { detectImage };
