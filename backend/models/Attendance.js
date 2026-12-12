const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true, index: true },
  lecture: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  date: { type: String, required: true },             // YYYY-MM-DD
  time: { type: String, required: true },
}, { timestamps: true });

schema.index({ lecture: 1, student: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', schema, 'attendance_records');
