const mongoose = require('mongoose');

module.exports = mongoose.model('Teacher', new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  // Optional classroom geofence. If set, scans must be within `radius` metres.
  location: { latitude: Number, longitude: Number, radius: { type: Number, default: 50 } },
}, { timestamps: true }), 'teachers');
