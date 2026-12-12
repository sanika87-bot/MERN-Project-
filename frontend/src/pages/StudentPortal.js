import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { api, errMsg, fmt12 } from '../api';
import { Icon, Avatar } from '../ui';

const LABEL = { live: 'Live now', upcoming: 'Upcoming', over: 'Finished', none: 'No lecture today' };

function ScanPanel({ s, onMarked, onClose }) {
  const [msg, setMsg] = useState(null);
  const [camErr, setCamErr] = useState('');
  const busy = useRef(false);
  const done = useRef(false);

  const submit = async (code) => {
    if (busy.current || done.current) return;
    busy.current = true;
    try {
      const { data } = await api.post('/student/mark', { studentId: s.studentId, code });
      done.current = true;
      setMsg({ ok: true, text: data.message });
      onMarked();
    } catch (e) {
      setMsg({ ok: false, text: errMsg(e) });
      setTimeout(() => { busy.current = false; }, 2500);
    }
  };

  useEffect(() => {
    const sc = new Html5Qrcode('student-reader');
    const started = sc.start({ facingMode: 'environment' }, { fps: 10, qrbox: 230 }, (text) => submit(text))
      .catch(() => setCamErr('Live camera needs a secure (HTTPS) connection. Use “Take a photo of the QR” below instead.'));
    return () => { started.then(() => sc.stop()).then(() => sc.clear()).catch(() => {}); };
    // eslint-disable-next-line
  }, []);

  const fromPhoto = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await new Html5Qrcode('photo-reader').scanFile(file, false);
      busy.current = false;
      submit(text);
    } catch { setMsg({ ok: false, text: 'Could not read a QR from that photo. Retake it closer and in focus.' }); }
  };

  return (
    <div className="modal" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <div><h3>Scan QR</h3><span className="muted small">{s.subject} · valid for 3 minutes after your teacher generates it</span></div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div id="student-reader" style={{ display: done.current ? 'none' : 'block' }} />
        {camErr && <div className="alert err">{camErr}</div>}
        {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</div>}
        {done.current
          ? <button className="btn" onClick={onClose}>Done</button>
          : <label className="btn btn-outline file"><Icon name="camera" size={17} /> Take a photo of the QR
              <input type="file" accept="image/*" capture="environment" hidden onChange={fromPhoto} /></label>}
        <div id="photo-reader" style={{ display: 'none' }} />
      </div>
    </div>
  );
}

export default function StudentPortal() {
  const [enr, setEnr] = useState(localStorage.getItem('enr') || '');
  const [subjects, setSubjects] = useState(null);
  const [scanning, setScanning] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async (no = enr) => {
    try {
      const { data } = await api.post('/student/subjects', { enrollmentNo: no });
      setSubjects(data); setErr(''); localStorage.setItem('enr', no);
    } catch (e) { setErr(errMsg(e)); setSubjects(null); }
  };

  useEffect(() => { if (enr) load(enr); /* eslint-disable-next-line */ }, []);
  useEffect(() => { if (!subjects) return undefined; const t = setInterval(() => load(), 30000); return () => clearInterval(t); /* eslint-disable-next-line */ }, [subjects]);

  const submit = async (e) => { e.preventDefault(); setBusy(true); setScanning(null); await load(); setBusy(false); };
  const switchUser = () => { localStorage.removeItem('enr'); setEnr(''); setSubjects(null); };
  const me = subjects && subjects[0];

  return (
    <div className="portal">
      <header className="portal-top">
        <Link to="/" className="back"><Icon name="back" size={18} /></Link>
        <div className="brand dark"><span className="logo sm">QR</span><span>Student Portal</span></div>
      </header>

      {!me ? (
        <form className="card portal-login" onSubmit={submit}>
          <h1>Mark your attendance</h1>
          <p className="muted">Enter your enrollment number to see your subjects and today's lectures.</p>
          {err && <div className="alert err">{err}</div>}
          <label>Enrollment number<input required autoFocus placeholder="e.g. EN24125657" value={enr} onChange={(e) => setEnr(e.target.value)} /></label>
          <button className="btn btn-lg" disabled={busy}>{busy ? 'Checking…' : 'Continue'}</button>
        </form>
      ) : (
        <>
          <section className="id-card">
            <Avatar name={me.fullName} size={52} />
            <div><strong>{me.fullName}</strong><span>{me.className} · Div {me.division}</span><span className="mono">{enr}</span></div>
            <button className="link light" onClick={switchUser}>Switch</button>
          </section>
          {err && <div className="alert err">{err}</div>}
          <div className="section-title">Your subjects <button className="icon-btn" onClick={() => load()} title="Refresh"><Icon name="refresh" size={16} /></button></div>
          <div className="subjects">
            {subjects.map((s) => (
              <div className={`subject ${s.status}`} key={s.studentId}>
                <div className="row between"><h3>{s.subject}</h3><span className={`badge ${s.marked ? 'present' : s.status}`}>{s.marked ? 'Marked' : LABEL[s.status]}</span></div>
                <span className="muted small">Teacher: {s.teacher}</span>
                <div className="slots">
                  {s.slots.length ? s.slots.map((l, i) => <span key={i} className="chip on"><Icon name="clock" size={13} /> {fmt12(l.startTime)} – {fmt12(l.endTime)}</span>) : <span className="muted small">No lecture today</span>}
                </div>
                {s.marked ? <div className="marked"><Icon name="check" size={18} /> Attendance marked for today</div>
                  : s.status === 'live' ? <button className="btn" onClick={() => setScanning(s)}><Icon name="qr" size={17} /> Scan QR to mark attendance</button>
                  : <button className="btn" disabled>Scanning opens during the lecture</button>}
              </div>
            ))}
          </div>
        </>
      )}
      {scanning && <ScanPanel key={scanning.studentId} s={scanning} onMarked={() => load()} onClose={() => setScanning(null)} />}
    </div>
  );
}
