import React, { useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getTeacher, logout, fmt12, pad } from '../api';
import { Icon, Avatar } from '../ui';

const links = [
  ['/dashboard', 'Dashboard', 'home'],
  ['/students', 'Students', 'users'],
  ['/lectures', 'Timetable', 'calendar'],
  ['/live-qr', 'Live QR', 'qr'],
  ['/attendance', 'Attendance', 'chart'],
];

export default function Layout() {
  const nav = useNavigate();
  const loc = useLocation();
  const teacher = getTeacher();
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(t); }, []);

  if (!localStorage.getItem('token') || !teacher) return <Navigate to="/login" />;
  const title = (links.find((l) => loc.pathname.startsWith(l[0])) || [])[1] || '';
  const date = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const doLogout = () => { logout(); nav('/login'); };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="logo sm">QR</span><span>Attendance</span></div>
        <nav>
          {links.map(([to, label, icon]) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon name={icon} size={19} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="me">
          <Avatar name={teacher.name} size={38} />
          <div className="me-info"><strong>{teacher.name}</strong><span>{teacher.email}</span></div>
          <button className="icon-btn" onClick={doLogout} title="Log out"><Icon name="logout" /></button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <h2>{title}</h2>
          <div className="topbar-right">
            <span className="clock"><Icon name="clock" size={16} /> {date} · {fmt12(`${pad(now.getHours())}:${pad(now.getMinutes())}`)}</span>
            <button className="icon-btn mobile-only" onClick={doLogout} title="Log out"><Icon name="logout" /></button>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
