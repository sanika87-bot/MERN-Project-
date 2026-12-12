import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Home, Login, Register } from './pages/Auth';
import Layout from './pages/Layout';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Lectures from './pages/Lectures';
import LiveQR from './pages/LiveQR';
import Attendance from './pages/Attendance';
import StudentPortal from './pages/StudentPortal';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/student" element={<StudentPortal />} />
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/lectures" element={<Lectures />} />
          <Route path="/live-qr" element={<LiveQR />} />
          <Route path="/attendance" element={<Attendance />} />
        </Route>
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
