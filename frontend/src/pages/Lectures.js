import React, { useEffect, useState } from 'react';
import { api, errMsg, DAYS, fmt12 } from '../api';
import TimePicker from '../TimePicker';
import { Icon, PageHeader, Empty } from '../ui';

const empty = { subject: '', className: '', division: '', days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '10:00' };
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export default function Lectures() {
  const [list, setList] = useState([]);
  const [students, setStudents] = useState([]);
  const [f, setF] = useState(empty);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = () => { api.get('/lectures').then((r) => setList(r.data)); api.get('/students').then((r) => setStudents(r.data)); };
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const uniq = (k) => [...new Set(students.map((s) => s[k]))];
  const toggleDay = (d) => setF({ ...f, days: f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d] });

  const add = async (e) => {
    e.preventDefault();
    try { await api.post('/lectures', f); setMsg({ ok: 'Lecture slot saved.' }); load(); }
    catch (ex) { setMsg({ err: errMsg(ex) }); }
  };
  const remove = async (l) => {
    if (!window.confirm(`Delete ${l.subject} (${l.className}-${l.division}) and its attendance records?`)) return;
    await api.delete(`/lectures/${l._id}`); load();
  };
  const today = new Date().getDay();

  return (
    <>
      <PageHeader title="Timetable" sub="Your weekly lecture slots. QR codes can only be generated, and scanned, inside these times.">
        <button className="btn" onClick={() => setOpen(!open)}><Icon name={open ? 'x' : 'plus'} size={16} /> {open ? 'Close' : 'Add lecture slot'}</button>
      </PageHeader>
      {msg?.ok && <div className="alert ok">{msg.ok}</div>}
      {msg?.err && <div className="alert err">{msg.err}</div>}

      {open && (
        <form className="card" onSubmit={add}>
          <div className="card-head"><h3>New lecture slot</h3><span className="muted small">Use the same subject, class and division as your students.</span></div>
          <div className="grid">
            <label>Subject<input required list="subs" value={f.subject} onChange={set('subject')} /></label>
            <label>Class<input required list="cls" value={f.className} onChange={set('className')} /></label>
            <label>Division<input required list="divs" value={f.division} onChange={set('division')} /></label>
            <TimePicker label="Start time" value={f.startTime} onChange={(v) => setF({ ...f, startTime: v })} />
            <TimePicker label="End time" value={f.endTime} onChange={(v) => setF({ ...f, endTime: v })} />
          </div>
          <datalist id="subs">{uniq('subject').map((v) => <option key={v} value={v} />)}</datalist>
          <datalist id="cls">{uniq('className').map((v) => <option key={v} value={v} />)}</datalist>
          <datalist id="divs">{uniq('division').map((v) => <option key={v} value={v} />)}</datalist>
          <div className="field"><span>Repeats on</span>
            <div className="chips">{ORDER.map((d) => <button type="button" key={d} className={`chip ${f.days.includes(d) ? 'on' : ''}`} onClick={() => toggleDay(d)}>{DAYS[d]}</button>)}</div>
          </div>
          <button className="btn">Save slot</button>
        </form>
      )}

      {list.length ? (
        <div className="week">
          {ORDER.map((d) => {
            const items = list.filter((l) => l.days.includes(d)).sort((a, b) => a.startTime.localeCompare(b.startTime));
            return (
              <div key={d} className={`day ${d === today ? 'today' : ''}`}>
                <div className="day-head">{DAYS[d]}{d === today && <span className="badge live">Today</span>}</div>
                {items.map((l) => (
                  <div className="slot" key={l._id + d}>
                    <div className="slot-time">{fmt12(l.startTime)} – {fmt12(l.endTime)}</div>
                    <strong>{l.subject}</strong>
                    <span className="muted small">{l.className} · Div {l.division}</span>
                    <button className="icon-btn danger slot-del" onClick={() => remove(l)} title="Delete slot"><Icon name="trash" size={15} /></button>
                  </div>
                ))}
                {!items.length && <span className="muted small">No lectures</span>}
              </div>
            );
          })}
        </div>
      ) : <div className="card"><Empty icon="calendar" title="Your timetable is empty" text="Add your first lecture slot to start taking attendance." /></div>}
    </>
  );
}
