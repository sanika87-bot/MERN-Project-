const mongoose = require('mongoose');

module.exports = mongoose.model('Lecture', new mongoose.Schema({
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true, index: true },
  subject: { type: String, required: true, trim: true },
  className: { type: String, required: true, trim: true },
  division: { type: String, required: true, trim: true, uppercase: true },
  days: { type: [Number], required: true },          // 0 = Sunday ... 6 = Saturday
  startTime: { type: String, required: true },        // "HH:MM" 24h
  endTime: { type: String, required: true },
}, { timestamps: true }), 'lectures');
