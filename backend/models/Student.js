const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true, index: true },
  fullName: { type: String, required: true, trim: true },
  enrollmentNo: { type: String, required: true, trim: true },
  className: { type: String, required: true, trim: true },
  division: { type: String, required: true, trim: true, uppercase: true },
  subject: { type: String, required: true, trim: true },
}, { timestamps: true });

schema.index({ teacher: 1, enrollmentNo: 1, subject: 1 }, { unique: true });

module.exports = mongoose.model('Student', schema, 'class_students');
