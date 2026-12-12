// Imports students.xlsx into MongoDB. Run once: npm run seed
require('dotenv').config();
const path = require('path');
const xlsx = require('xlsx');
const mongoose = require('mongoose');
const Student = require('../models/Student');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const wb = xlsx.readFile(path.join(__dirname, '..', 'students.xlsx'));
  const rows = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 }).slice(1);

  let count = 0;
  for (const row of rows) {
    const studentId = row[0];
    const name = row[2] ?? row[1]; // Name sits in 3rd column in the provided sheet
    if (studentId == null || !name) continue;
    await Student.updateOne({ studentId: Number(studentId) }, { name: String(name).trim() }, { upsert: true });
    count++;
  }
  console.log(`Seeded ${count} students`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
