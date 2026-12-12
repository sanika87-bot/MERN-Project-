import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { api, errMsg, fmt12, pad, todayStr, matches } from '../api';
import { Icon, Avatar, PageHeader, Empty } from '../ui';

const fmt = (s) => `${Math.floor(s / 60)}:${pad(s % 60)}`;

export default function LiveQR() {
  const [lectures, setLectures] = useState([]);
  const [students, setStudents] = useState([]);
  const [att, setAtt] = useState([]);
  const [qr, setQr] = useState(null); // { lectureId, code, expiresAt, total }
  const [now, setNow] = useState(Date.now());
  const [err, setErr] = useState('');
  const panel = useRef(null);

  useEffect(() => {
    api.get('/lectures').then((r) => setLectures(r.data));
    api.get('/students').then((r) => setStudents(r.data));
  }, []);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const lectureId = qr && qr.lectureId;
  useEffect(() => {
    if (!lectureId) return undefined;
    const pull = () => api.get('/attendance', { params: { date: todayStr() } }).then((r) => setAtt(r.data)).catch(() => {});
    pull();
    const t = setInterval(pull, 4000);
    return () => clearInterval(t);
  }, [lectureId]);

  const d = new Date(now);
  const hhmm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const todays = lectures.filter((l) => l.days.includes(d.getDay())).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const statusOf = (l) => (hhmm < l.startTime ? 'upcoming' : hhmm > l.endTime ? 'over' : 'live');

  const generate = async (l) => {
    try {
      const { data } = await api.post(`/lectures/${l._id}/qr`);
      setQr({ lectureId: l._id, code: data.code, expiresAt: Date.now() + data.seconds * 1000, total: data.seconds * 1000 });
      setErr('');
    } catch (e) { setErr(errMsg(e)); }
  };

  const active = qr && lectures.find((l) => l._id === qr.lectureId);
  const left = qr ? Math.max(0, Math.ceil((qr.expiresAt - now) / 1000)) : 0;
  const enrolled = active ? students.filter((s) => matches(s, active)) : [];
  const byId = new Map(students.map((s) => [s._id, s]));
  const records = active ? att.filter((a) => a.lecture === active._id) : [];
  const pct = qr ? Math.min(100, Math.max(0, ((qr.expiresAt - now) / qr.total) * 100)) : 0;

  return (
    <>
      <PageHeader title="Live QR" sub="Generate a QR during your lecture and show it to the class. Each QR is valid for 3 minutes." />
      {err && <div className="alert err">{err}</div>}

      <div className="live">
        <section className="card qr-panel" ref={panel}>
          {active ? (
            <>
              <div className="row between">
                <div className="left"><h3>{active.subject}</h3><span className="muted small">{active.className} · Div {active.division} · {fmt12(active.startTime)} – {fmt12(active.endTime)}</span></div>
                <button className="icon-btn" title="Full screen" onClick={() => panel.current && panel.current.requestFullscreen && panel.current.requestFullscreen()}><Icon name="expand" /></button>
              </div>
              {left > 0 ? (
                <>
                  <div className="qr-frame"><QRCodeSVG value={qr.code} size={300} level="M" /></div>
                  <div className={`countdown ${left <= 30 ? 'low' : ''}`}>{fmt(left)}</div>
                  <div className="timer"><span className={left <= 30 ? 'low' : ''} style={{ width: `${pct}%` }} /></div>
                  <p className="muted small">Students: open the Student Portal → tap “Scan QR”.</p>
                </>
              ) : (
                <div className="expired"><Icon name="clock" size={28} /><strong>This QR has expired</strong><span className="muted small">Generate a new one so students can scan.</span></div>
              )}
              <button className="btn" onClick={() => generate(active)}><Icon name="refresh" size={16} /> Generate new QR</button>
            </>
          ) : (
            <Empty icon="qr" title="No QR yet" text="Pick a live lecture from the list and press Generate QR." />
          )}
        </section>

        <div className="stack-col">
          {active && (
            <section className="card">
              <div className="card-head"><h3>Check-ins</h3><span className="badge live">Live</span></div>
              <div className="big-count">{records.length}<span> / {enrolled.length} present</span></div>
              <div className="progress lg"><span style={{ width: `${enrolled.length ? (records.length / enrolled.length) * 100 : 0}%` }} /></div>
              <div className="recent">
                {records.slice(0, 8).map((r) => {
                  const s = byId.get(r.student);
                  return s ? <div className="person tight" key={r._id}><Avatar name={s.fullName} size={30} /><span>{s.fullName}</span><span className="muted small push">{r.time}</span></div> : null;
                })}
                {!records.length && <p className="muted small">Waiting for the first scan…</p>}
              </div>
            </section>
          )}
          <section className="card">
            <div className="card-head"><h3>Today's lectures</h3></div>
            {todays.map((l) => {
              const st = statusOf(l);
              return (
                <div className={`lec-row ${qr && qr.lectureId === l._id ? 'sel' : ''}`} key={l._id}>
                  <div><strong>{l.subject}</strong><div className="muted small">{l.className}-{l.division} · {fmt12(l.startTime)} – {fmt12(l.endTime)}</div></div>
                  {st === 'live' ? <button className="btn btn-sm" onClick={() => generate(l)}>Generate QR</button>
                    : <span className={`badge ${st}`}>{st === 'upcoming' ? 'Upcoming' : 'Finished'}</span>}
                </div>
              );
            })}
            {!todays.length && <Empty icon="calendar" title="No lectures today" text="Add a slot in the Timetable page." />}
          </section>
        </div>
      </div>
    </>
  );
}
