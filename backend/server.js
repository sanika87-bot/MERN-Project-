require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Teacher = require('./models/Teacher');
const Student = require('./models/Student');
const Lecture = require('./models/Lecture');
const Attendance = require('./models/Attendance');
const QrSession = require('./models/QrSession');

const app = express();
const PORT = process.env.PORT || 5000;
const QR_SECONDS = 180; // a generated QR is valid for 3 minutes
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

app.use(cors());
app.use(express.json());

// ---------- helpers ----------
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => {
    console.error(e);
    if (e.code === 11000) return res.status(409).json({ message: 'This record already exists.' });
    if (e.name === 'ValidationError') return res.status(400).json({ message: 'Please fill all required fields.' });
    res.status(500).json({ message: 'Server error.' });
  });

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.teacherId = jwt.verify(token, JWT_SECRET).id;
    next();
  } catch {
    res.status(401).json({ message: 'Session expired. Please log in again.' });
  }
}

const signToken = (t) => jwt.sign({ id: t._id }, JWT_SECRET, { expiresIn: '7d' });
const publicTeacher = (t) => ({ id: t._id, name: t.name, email: t.email });

// ---------- auth ----------
app.post('/api/auth/register', wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6)
    return res.status(400).json({ message: 'Name, email and a password of 6+ characters are required.' });
  if (await Teacher.findOne({ email: email.toLowerCase() }))
    return res.status(409).json({ message: 'An account with this email already exists.' });
  const teacher = await Teacher.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: signToken(teacher), teacher: publicTeacher(teacher) });
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const { email, password } = req.body;
  const teacher = await Teacher.findOne({ email: (email || '').toLowerCase() });
  if (!teacher || !(await bcrypt.compare(password || '', teacher.password)))
    return res.status(401).json({ message: 'Invalid email or password.' });
  res.json({ token: signToken(teacher), teacher: publicTeacher(teacher) });
}));

app.get('/api/auth/me', auth, wrap(async (req, res) => {
  const teacher = await Teacher.findById(req.teacherId);
  if (!teacher) return res.status(401).json({ message: 'Account not found.' });
  res.json(publicTeacher(teacher));
}));

// ---------- students ----------
app.get('/api/students', auth, wrap(async (req, res) => {
  res.json(await Student.find({ teacher: req.teacherId }).sort({ className: 1, division: 1, subject: 1, enrollmentNo: 1 }));
}));

app.post('/api/students', auth, wrap(async (req, res) => {
  const { fullName, enrollmentNo, className, division, subject } = req.body;
  res.status(201).json(await Student.create({ teacher: req.teacherId, fullName, enrollmentNo, className, division, subject }));
}));

app.post('/api/students/bulk', auth, wrap(async (req, res) => {
  const rows = (req.body.students || []).filter((r) =>
    r.fullName && r.enrollmentNo && r.className && r.division && r.subject);
  if (!rows.length) return res.status(400).json({ message: 'No valid rows found.' });
  const ops = rows.map((r) => {
    const doc = {
      fullName: String(r.fullName).trim(), enrollmentNo: String(r.enrollmentNo).trim(),
      className: String(r.className).trim(), division: String(r.division).trim().toUpperCase(),
      subject: String(r.subject).trim(),
    };
    return { updateOne: {
      filter: { teacher: req.teacherId, enrollmentNo: doc.enrollmentNo, subject: doc.subject },
      update: { $set: doc, $setOnInsert: { teacher: req.teacherId } }, upsert: true } };
  });
  await Student.bulkWrite(ops);
  res.json({ message: `${rows.length} student(s) saved.` });
}));

app.put('/api/students/:id', auth, wrap(async (req, res) => {
  const { fullName, enrollmentNo, className, division, subject } = req.body;
  const s = await Student.findOneAndUpdate({ _id: req.params.id, teacher: req.teacherId },
    { fullName, enrollmentNo, className, division, subject }, { new: true, runValidators: true });
  if (!s) return res.status(404).json({ message: 'Student not found.' });
  res.json(s);
}));

app.delete('/api/students/:id', auth, wrap(async (req, res) => {
  await Student.deleteOne({ _id: req.params.id, teacher: req.teacherId });
  await Attendance.deleteMany({ student: req.params.id, teacher: req.teacherId });
  res.json({ message: 'Deleted.' });
}));

// ---------- lectures (teacher's timetable) ----------
const validTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '');

app.get('/api/lectures', auth, wrap(async (req, res) => {
  res.json(await Lecture.find({ teacher: req.teacherId }).sort({ startTime: 1 }));
}));

app.post('/api/lectures', auth, wrap(async (req, res) => {
  const { subject, className, division, days, startTime, endTime } = req.body;
  if (!validTime(startTime) || !validTime(endTime) || startTime >= endTime)
    return res.status(400).json({ message: 'End time must be after start time.' });
  if (!Array.isArray(days) || !days.length)
    return res.status(400).json({ message: 'Select at least one day.' });
  res.status(201).json(await Lecture.create({ teacher: req.teacherId, subject, className, division, days, startTime, endTime }));
}));

app.delete('/api/lectures/:id', auth, wrap(async (req, res) => {
  await Lecture.deleteOne({ _id: req.params.id, teacher: req.teacherId });
  await Attendance.deleteMany({ lecture: req.params.id, teacher: req.teacherId });
  await QrSession.deleteMany({ lecture: req.params.id });
  res.json({ message: 'Deleted.' });
}));

// ---------- attendance ----------
const pad = (n) => String(n).padStart(2, '0');
const hhmmOf = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dateOf = (d) => d.toLocaleDateString('en-CA'); // YYYY-MM-DD (local)

// Public (student side): enter enrollment no -> list subjects + today's lecture slots
app.post('/api/student/subjects', wrap(async (req, res) => {
  const enrollmentNo = String(req.body.enrollmentNo || '').trim();
  if (!enrollmentNo) return res.status(400).json({ message: 'Enter your enrollment number.' });
  const records = await Student.find({ enrollmentNo }).populate('teacher', 'name').lean();
  if (!records.length) return res.status(404).json({ message: 'No subjects found for this enrollment number.' });

  const now = new Date();
  const hhmm = hhmmOf(now);
  const out = [];
  for (const r of records) {
    const slots = await Lecture.find({
      teacher: r.teacher._id, subject: r.subject, className: r.className,
      division: r.division, days: now.getDay(),
    }).sort({ startTime: 1 }).lean();
    const marked = slots.length > 0 && !!(await Attendance.exists({
      student: r._id, date: dateOf(now), lecture: { $in: slots.map((l) => l._id) },
    }));
    const live = slots.some((l) => l.startTime <= hhmm && hhmm <= l.endTime);
    const upcoming = slots.some((l) => l.startTime > hhmm);
    out.push({
      studentId: r._id, fullName: r.fullName, subject: r.subject, className: r.className,
      division: r.division, teacher: r.teacher.name,
      slots: slots.map((l) => ({ startTime: l.startTime, endTime: l.endTime })),
      marked, status: live ? 'live' : upcoming ? 'upcoming' : slots.length ? 'over' : 'none',
    });
  }
  res.json(out);
}));

// Teacher: generate a QR for a running lecture. Valid for 3 minutes (never beyond the slot end).
app.post('/api/lectures/:id/qr', auth, wrap(async (req, res) => {
  const lecture = await Lecture.findOne({ _id: req.params.id, teacher: req.teacherId });
  if (!lecture) return res.status(404).json({ message: 'Lecture not found.' });

  const now = new Date();
  const hhmm = hhmmOf(now);
  if (!lecture.days.includes(now.getDay()) || hhmm < lecture.startTime || hhmm > lecture.endTime)
    return res.status(400).json({ message: 'This lecture is not running right now.' });

  const [eh, em] = lecture.endTime.split(':').map(Number);
  const end = new Date(now); end.setHours(eh, em, 59, 0);
  const seconds = Math.max(1, Math.min(QR_SECONDS, Math.floor((end - now) / 1000)));

  await QrSession.deleteMany({ lecture: lecture._id }); // a new QR replaces the old one
  const session = await QrSession.create({
    lecture: lecture._id, teacher: req.teacherId,
    code: crypto.randomBytes(6).toString('hex'),
    expiresAt: new Date(now.getTime() + seconds * 1000),
  });
  res.json({ code: session.code, seconds });
}));

// Public (student side): student scans the teacher's QR to mark attendance
app.post('/api/student/mark', wrap(async (req, res) => {
  const { studentId, code } = req.body;
  if (!mongoose.isValidObjectId(studentId) || !code) return res.status(400).json({ message: 'Invalid request.' });

  const student = await Student.findById(studentId);
  if (!student) return res.status(404).json({ message: 'Student not found.' });

  const session = await QrSession.findOne({ code: String(code).trim() });
  if (!session || session.expiresAt < new Date())
    return res.status(400).json({ message: 'This QR has expired. Ask your teacher to generate a new one (a QR is valid for 3 minutes).' });

  const lecture = await Lecture.findById(session.lecture);
  if (!lecture || String(lecture.teacher) !== String(student.teacher) || lecture.subject !== student.subject ||
      lecture.className !== student.className || lecture.division !== student.division)
    return res.status(403).json({ message: `This QR is for ${lecture ? lecture.subject : 'another lecture'}, not for ${student.subject}.` });

  const now = new Date();
  try {
    await Attendance.create({ teacher: student.teacher, lecture: lecture._id, student: student._id, date: dateOf(now), time: now.toLocaleTimeString('en-US') });
  } catch (e) {
    if (e.code === 11000) return res.status(400).json({ message: 'Your attendance is already marked for this lecture.' });
    throw e;
  }
  res.json({ message: `Attendance marked for ${student.subject}. Thank you, ${student.fullName}!` });
}));

app.get('/api/attendance', auth, wrap(async (req, res) => {
  const filter = { teacher: req.teacherId };
  if (req.query.date) filter.date = req.query.date;
  res.json(await Attendance.find(filter).select('lecture student date time createdAt').sort({ createdAt: -1 }));
}));

// ---------- start ----------
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server is running on http://localhost:${PORT}`));
  })
  .catch((err) => { console.error('MongoDB connection error:', err.message); process.exit(1); });
