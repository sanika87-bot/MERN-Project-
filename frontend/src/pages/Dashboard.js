import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getTeacher, greeting, fmt12, pad, todayStr, matches } from '../api';
import { Icon, Stat, Empty } from '../ui';

export default function Dashboard() {
  const teacher = getTeacher();
  const [data, setData] = useState(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const load = () => Promise.all([api.get('/students'), api.get('/lectures'), api.get('/attendance', { params: { date: todayStr() } })])
      .then(([s, l, a]) => setData({ students: s.data, lectures: l.data, att: a.data })).catch(() => {});
    load();
    const t = setInterval(() => { load(); setNow(new Date()); }, 15000);
    return () => clearInterval(t);
  }, []);

  if (!data) return <p className="muted">Loading your dashboard…</p>;
  const { students, lectures, att } = data;
  const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const todays = lectures.filter((l) => l.days.includes(now.getDay())).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const status = (l) => (hhmm < l.startTime ? 'upcoming' : hhmm > l.endTime ? 'over' : 'live');
  const stat = (l) => ({ total: students.filter((s) => matches(s, l)).length, present: att.filter((a) => a.lecture === l._id).length });

  const held = todays.filter((l) => status(l) !== 'upcoming').map(stat);
  const expected = held.reduce((n, x) => n + x.total, 0);
  const presentHeld = held.reduce((n, x) => n + x.present, 0);
  const rate = expected ? `${Math.round((presentHeld / expected) * 100)}%` : '—';
  const live = todays.find((l) => status(l) === 'live');
  const next = todays.find((l) => status(l) === 'upcoming');
  const uniqueStudents = new Set(students.map((s) => s.enrollmentNo)).size;
  const first = teacher.name.split(' ')[0];

  const steps = [
    ['Add your students', students.length > 0, '/students'],
    ['Set your lecture timetable', lectures.length > 0, '/lectures'],
    ['Generate a QR during a lecture', att.length > 0, '/live-qr'],
  ];

  return (
    <>
      <section className="banner">
        <div>
          <p className="banner-eyebrow">{greeting()}</p>
          <h1>{first}, here's your day at a glance</h1>
          <p>{live ? `${live.subject} (${live.className}-${live.division}) is live until ${fmt12(live.endTime)}.`
            : next ? `Next up: ${next.subject} (${next.className}-${next.division}) at ${fmt12(next.startTime)}.`
            : todays.length ? 'All of today\'s lectures are finished.' : 'No lectures are scheduled for today.'}</p>
        </div>
        {live && <Link className="btn btn-light" to="/live-qr"><Icon name="qr" size={18} /> Open Live QR</Link>}
      </section>

      <div className="stats">
        <Stat icon="users" label="Students" value={uniqueStudents} tone="indigo" />
        <Stat icon="calendar" label="Lectures today" value={todays.length} tone="amber" />
        <Stat icon="check" label="Present today" value={att.length} tone="green" />
        <Stat icon="chart" label="Attendance rate" value={rate} tone="blue" sub={expected ? `${presentHeld} of ${expected} so far` : 'No lecture held yet'} />
      </div>

      <div className="two-col">
        <section className="card">
          <div className="card-head"><h3>Today's schedule</h3><Link to="/lectures" className="small">Manage timetable</Link></div>
          {todays.length ? todays.map((l) => {
            const st = status(l); const c = stat(l);
            return (
              <div className="sched" key={l._id}>
                <div className="sched-time">{fmt12(l.startTime)}<span>{fmt12(l.endTime)}</span></div>
                <div className={`sched-bar ${st}`} />
                <div className="sched-body">
                  <strong>{l.subject}</strong>
                  <span className="muted small">{l.className} · Div {l.division}</span>
                  <div className="progress"><span style={{ width: `${c.total ? (c.present / c.total) * 100 : 0}%` }} /></div>
                </div>
                <div className="sched-side">
                  <span className={`badge ${st}`}>{st === 'live' ? 'Live now' : st === 'upcoming' ? 'Upcoming' : 'Finished'}</span>
                  <span className="small muted">{c.present}/{c.total} present</span>
                </div>
              </div>
            );
          }) : <Empty icon="calendar" title="Nothing scheduled today" text="Add lecture slots in the timetable."><Link className="btn btn-sm" to="/lectures">Open timetable</Link></Empty>}
        </section>

        <section className="card">
          <div className="card-head"><h3>Getting started</h3></div>
          <ol className="steps">
            {steps.map(([t, done, to]) => (
              <li key={t} className={done ? 'done' : ''}>
                <span className="step-dot">{done ? <Icon name="check" size={14} /> : ''}</span>
                <Link to={to}>{t}</Link>
              </li>
            ))}
          </ol>
          <p className="muted small">Students open the Student Portal, enter their enrollment number and scan the QR you show in class.</p>
        </section>
      </div>
    </>
  );
}
