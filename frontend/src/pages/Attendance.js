import React, { useEffect, useMemo, useState } from 'react';
import { api, DAYS, fmt12, todayStr } from '../api';
import { Icon, Avatar, Stat, PageHeader, Empty } from '../ui';

export default function Attendance() {
  const [date, setDate] = useState(todayStr());
  const [lectureId, setLectureId] = useState('');
  const [lectures, setLectures] = useState([]);
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api.get('/lectures').then((r) => { setLectures(r.data); if (r.data[0]) setLectureId((id) => id || r.data[0]._id); });
    api.get('/students').then((r) => setStudents(r.data));
  }, []);
  useEffect(() => { api.get('/attendance', { params: { date } }).then((r) => setRecords(r.data)); }, [date]);

  const lecture = lectures.find((l) => l._id === lectureId);
  const rows = useMemo(() => {
    if (!lecture) return [];
    const present = new Map(records.filter((r) => r.lecture === lectureId).map((r) => [r.student, r.time]));
    return students
      .filter((s) => s.subject === lecture.subject && s.className === lecture.className && s.division === lecture.division)
      .map((s) => ({ ...s, time: present.get(s._id) }));
  }, [lecture, students, records, lectureId]);

  const presentCount = rows.filter((r) => r.time).length;
  const absentCount = rows.length - presentCount;
  const rate = rows.length ? Math.round((presentCount / rows.length) * 100) : 0;
  const shown = rows.filter((r) =>
    (filter === 'all' || (filter === 'present' ? r.time : !r.time)) &&
    `${r.fullName} ${r.enrollmentNo}`.toLowerCase().includes(q.toLowerCase()));
  const dayOk = lecture && lecture.days.includes(new Date(`${date}T12:00:00`).getDay());

  const exportCsv = () => {
    const lines = ['Enrollment No,Name,Status,Time', ...rows.map((r) => `${r.enrollmentNo},"${r.fullName}",${r.time ? 'Present' : 'Absent'},${r.time || ''}`)];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    a.download = `attendance_${lecture.subject}_${lecture.className}-${lecture.division}_${date}.csv`;
    a.click();
  };

  return (
    <>
      <PageHeader title="Attendance" sub="Review who attended each lecture and export the sheet.">
        <button className="btn btn-outline" onClick={exportCsv} disabled={!rows.length}><Icon name="download" size={16} /> Export CSV</button>
      </PageHeader>

      <div className="card toolbar">
        <label>Date<input type="date" value={date} max={todayStr()} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="grow">Lecture
          <select value={lectureId} onChange={(e) => setLectureId(e.target.value)}>
            {lectures.map((l) => <option key={l._id} value={l._id}>{l.subject} · {l.className}-{l.division} · {fmt12(l.startTime)}–{fmt12(l.endTime)} ({l.days.map((d) => DAYS[d]).join(', ')})</option>)}
          </select>
        </label>
      </div>

      {lecture ? (
        <>
          {!dayOk && <div className="alert warn">This lecture is not scheduled on the selected day, so no attendance is expected.</div>}
          <div className="stats">
            <Stat icon="users" label="Enrolled" value={rows.length} tone="indigo" />
            <Stat icon="check" label="Present" value={presentCount} tone="green" />
            <Stat icon="x" label="Absent" value={absentCount} tone="red" />
            <Stat icon="chart" label="Attendance rate" value={`${rate}%`} tone="blue" />
          </div>

          <div className="card">
            <div className="toolbar">
              <div className="input-icon grow"><span className="lead"><Icon name="search" size={16} /></span>
                <input className="pl" placeholder="Search student…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
              <div className="seg">
                {['all', 'present', 'absent'].map((x) => <button key={x} className={filter === x ? 'on' : ''} onClick={() => setFilter(x)}>{x[0].toUpperCase() + x.slice(1)}</button>)}
              </div>
            </div>
            {shown.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Student</th><th>Enrollment</th><th>Status</th><th>Marked at</th></tr></thead>
                  <tbody>
                    {shown.map((r) => (
                      <tr key={r._id}>
                        <td><div className="person"><Avatar name={r.fullName} /><strong>{r.fullName}</strong></div></td>
                        <td>{r.enrollmentNo}</td>
                        <td><span className={`badge ${r.time ? 'present' : 'absent'}`}>{r.time ? 'Present' : 'Absent'}</span></td>
                        <td>{r.time || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty icon="users" title="No students to show" text={rows.length ? 'Nothing matches your search or filter.' : 'No students are enrolled for this lecture yet.'} />}
          </div>
        </>
      ) : <div className="card"><Empty icon="calendar" title="Add a lecture first" text="Create a slot in the Timetable page to see attendance." /></div>}
    </>
  );
}
