import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errMsg } from '../api';
import { Icon } from '../ui';

const Logo = () => <span className="logo">QR</span>;

export function Home() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="brand dark"><Logo /> <span>QR Attendance</span></div>
        <Link className="btn btn-outline btn-sm" to="/login">Teacher login</Link>
      </header>
      <section className="hero">
        <span className="pill"><Icon name="zap" size={14} /> Smart attendance for classrooms</span>
        <h1>Attendance that takes <span className="grad">seconds</span>, not minutes.</h1>
        <p>Teachers show a time-limited QR code. Students scan it from their own phones. Every record is saved securely and can be exported anytime.</p>
        <div className="hero-cta">
          <Link className="btn btn-lg" to="/login">I'm a Teacher</Link>
          <Link className="btn btn-outline btn-lg" to="/student">I'm a Student</Link>
        </div>
      </section>
      <section className="features">
        {[
          ['clock', 'Time-bound QR', 'Each QR expires 3 minutes after it is generated and never outlives the lecture.'],
          ['users', 'Class-aware', 'Only students enrolled in that subject, class and division can be marked present.'],
          ['chart', 'Live tracking', 'Watch students check in live, then export the attendance sheet as CSV.'],
        ].map(([i, t, d]) => (
          <div className="feature" key={t}><span className="stat-icon indigo"><Icon name={i} size={20} /></span><h3>{t}</h3><p className="muted">{d}</p></div>
        ))}
      </section>
    </div>
  );
}

function AuthForm({ mode }) {
  const nav = useNavigate();
  const isReg = mode === 'register';
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const { data } = await api.post(`/auth/${mode}`, f);
      localStorage.setItem('token', data.token);
      localStorage.setItem('teacher', JSON.stringify(data.teacher));
      nav('/dashboard');
    } catch (ex) { setErr(errMsg(ex)); }
    setBusy(false);
  };

  return (
    <div className="auth-split">
      <aside className="auth-brand">
        <div className="brand"><Logo /> <span>QR Attendance</span></div>
        <div>
          <h2>Run your attendance<br />the modern way.</h2>
          <ul>
            <li><Icon name="check" size={18} /> Time-limited QR codes</li>
            <li><Icon name="check" size={18} /> Students scan from their own phones</li>
            <li><Icon name="check" size={18} /> Live counts and CSV export</li>
          </ul>
        </div>
        <span className="small">© {new Date().getFullYear()} QR Attendance System</span>
      </aside>
      <main className="auth-main">
        <form className="auth-form" onSubmit={submit}>
          <h1>{isReg ? 'Create your account' : 'Welcome back'}</h1>
          <p className="muted">{isReg ? 'Register as a teacher to manage classes and attendance.' : 'Log in to your teacher dashboard.'}</p>
          {err && <div className="alert err">{err}</div>}
          {isReg && <label>Full name<input required value={f.name} onChange={set('name')} placeholder="e.g. Prof. Jane Doe" /></label>}
          <label>Email address<input required type="email" value={f.email} onChange={set('email')} placeholder="you@college.edu" /></label>
          <label>Password
            <div className="input-icon">
              <input required type={show ? 'text' : 'password'} minLength={6} value={f.password} onChange={set('password')} placeholder="At least 6 characters" />
              <button type="button" className="eye" onClick={() => setShow(!show)} aria-label="Show password"><Icon name={show ? 'eyeoff' : 'eye'} /></button>
            </div>
          </label>
          <button className="btn btn-lg" disabled={busy}>{busy ? 'Please wait…' : isReg ? 'Create account' : 'Log in'}</button>
          <p className="muted center">{isReg ? <>Already registered? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}</p>
          <p className="center small"><Link to="/">← Back to home</Link> · <Link to="/student">Student portal</Link></p>
        </form>
      </main>
    </div>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;
