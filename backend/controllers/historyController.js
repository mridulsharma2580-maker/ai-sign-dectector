const Prediction = require('../models/Prediction');

// GET /api/history
const getHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query = req.user ? { userId: req.user._id } : {};
    const total = await Prediction.countDocuments(query);
    const predictions = await Prediction.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-annotatedImage'); // exclude large base64 in list view

    res.json({
      predictions,
      page,
      pages: Math.ceil(total / limit),
      total,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/history/:id
const getPrediction = async (req, res) => {
  try {
    const prediction = await Prediction.findById(req.params.id);
    if (!prediction) return res.status(404).json({ message: 'Not found' });
    res.json(prediction);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/history/:id
const deletePrediction = async (req, res) => {
  try {
    await Prediction.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getHistory, getPrediction, deletePrediction };
