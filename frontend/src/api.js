import axios from 'axios';

export const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || `http://${window.location.hostname}:5000/api`,
});

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

export const errMsg = (e) => e.response?.data?.message || 'Something went wrong. Is the backend running?';
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const getTeacher = () => JSON.parse(localStorage.getItem('teacher') || 'null');
export const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('teacher'); };

// "14:30" -> "2:30 PM"
export const fmt12 = (t) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

export const pad = (n) => String(n).padStart(2, '0');
export const todayStr = () => new Date().toLocaleDateString('en-CA');
export const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
export const hue = (n = '') => [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
export const matches = (s, l) => s.subject === l.subject && s.className === l.className && s.division === l.division;
