import React, { useEffect, useState } from 'react';
import { api, errMsg } from '../api';
import { Icon, Avatar, PageHeader, Empty } from '../ui';

const empty = { fullName: '', enrollmentNo: '', className: '', division: '', subject: '' };
const TEMPLATE = 'Full Name,Enrollment No,Class,Division,Subject\nAsha Patil,EN001,SY BCA,A,Java\nRahul More,EN002,SY BCA,A,Java\n';

export default function Students() {
  const [list, setList] = useState([]);
  const [f, setF] = useState(empty);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [fc, setFc] = useState(''); const [fd, setFd] = useState(''); const [fs, setFs] = useState('');
  const [msg, setMsg] = useState(null);

  const load = () => api.get('/students').then((r) => setList(r.data)).catch((e) => setMsg({ err: errMsg(e) }));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const uniq = (k) => [...new Set(list.map((s) => s[k]))].sort();

  const add = async (e) => {
    e.preventDefault();
    try { await api.post('/students', f); setF(empty); setMsg({ ok: 'Student added.' }); load(); }
    catch (ex) { setMsg({ err: errMsg(ex) }); }
  };
  const remove = async (s) => {
    if (!window.confirm(`Delete ${s.fullName} (${s.subject})? Their attendance records will be removed too.`)) return;
    await api.delete(`/students/${s._id}`); load();
  };

  const importCsv = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const rows = reader.result.split(/\r?\n/).map((l) => l.split(',').map((c) => c.trim())).filter((r) => r.length >= 5 && r[0]);
      if (rows.length && /enroll/i.test(rows[0][1])) rows.shift();
      const students = rows.map(([fullName, enrollmentNo, className, division, subject]) => ({ fullName, enrollmentNo, className, division, subject }));
      try { const { data } = await api.post('/students/bulk', { students }); setMsg({ ok: data.message }); load(); }
      catch (ex) { setMsg({ err: errMsg(ex) }); }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const template = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([TEMPLATE], { type: 'text/csv' }));
    a.download = 'students_template.csv'; a.click();
  };

  const shown = list.filter((s) =>
    (!fc || s.className === fc) && (!fd || s.division === fd) && (!fs || s.subject === fs) &&
    `${s.fullName} ${s.enrollmentNo}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title="Students" sub={`${list.length} enrolment${list.length === 1 ? '' : 's'} across ${uniq('subject').length} subject(s)`}>
        <button className="btn btn-outline" onClick={template}><Icon name="download" size={16} /> Template</button>
        <label className="btn btn-outline file"><Icon name="upload" size={16} /> Import CSV<input type="file" accept=".csv" onChange={importCsv} hidden /></label>
        <button className="btn" onClick={() => setOpen(!open)}><Icon name={open ? 'x' : 'plus'} size={16} /> {open ? 'Close' : 'Add student'}</button>
      </PageHeader>

      {msg?.ok && <div className="alert ok">{msg.ok}</div>}
      {msg?.err && <div className="alert err">{msg.err}</div>}

      {open && (
        <form className="card" onSubmit={add}>
          <div className="card-head"><h3>New student</h3><span className="muted small">A student studying two subjects needs one entry per subject.</span></div>
          <div className="grid">
            <label>Full name<input required value={f.fullName} onChange={set('fullName')} /></label>
            <label>Enrollment no.<input required value={f.enrollmentNo} onChange={set('enrollmentNo')} /></label>
            <label>Class<input required value={f.className} onChange={set('className')} placeholder="e.g. SY BCA" /></label>
            <label>Division<input required value={f.division} onChange={set('division')} placeholder="e.g. A" /></label>
            <label>Subject<input required value={f.subject} onChange={set('subject')} placeholder="e.g. Java" /></label>
          </div>
          <button className="btn">Save student</button>
        </form>
      )}

      <div className="card">
        <div className="toolbar">
          <div className="input-icon grow"><span className="lead"><Icon name="search" size={16} /></span>
            <input className="pl" placeholder="Search by name or enrollment no." value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select value={fc} onChange={(e) => setFc(e.target.value)}><option value="">All classes</option>{uniq('className').map((v) => <option key={v}>{v}</option>)}</select>
          <select value={fd} onChange={(e) => setFd(e.target.value)}><option value="">All divisions</option>{uniq('division').map((v) => <option key={v}>{v}</option>)}</select>
          <select value={fs} onChange={(e) => setFs(e.target.value)}><option value="">All subjects</option>{uniq('subject').map((v) => <option key={v}>{v}</option>)}</select>
        </div>
        {shown.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>Enrollment</th><th>Class</th><th>Div</th><th>Subject</th><th /></tr></thead>
              <tbody>
                {shown.map((s) => (
                  <tr key={s._id}>
                    <td><div className="person"><Avatar name={s.fullName} /><strong>{s.fullName}</strong></div></td>
                    <td>{s.enrollmentNo}</td><td>{s.className}</td><td>{s.division}</td>
                    <td><span className="tag">{s.subject}</span></td>
                    <td className="right"><button className="icon-btn danger" onClick={() => remove(s)} title="Delete"><Icon name="trash" size={17} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="users" title={list.length ? 'No students match your filters' : 'No students yet'} text={list.length ? 'Try clearing the search or filters.' : 'Add students one by one or import a CSV file.'} />}
        <p className="muted small table-foot">Showing {shown.length} of {list.length}</p>
      </div>
    </>
  );
}
