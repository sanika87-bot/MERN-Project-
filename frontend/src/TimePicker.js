import React from 'react';

const pad = (n) => String(n).padStart(2, '0');

// 12-hour time picker with AM/PM. value / onChange use 24h "HH:MM" strings.
export default function TimePicker({ label, value, onChange }) {
  const [h24, m] = value.split(':').map(Number);
  const ap = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;

  const emit = (h, mm, a) => {
    let hh = h % 12;
    if (a === 'PM') hh += 12;
    onChange(`${pad(hh)}:${pad(mm)}`);
  };

  return (
    <div className="field">
      <span>{label}</span>
      <div className="timepick">
        <select value={h12} onChange={(e) => emit(+e.target.value, m, ap)}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => <option key={h} value={h}>{h}</option>)}
        </select>
        <select value={m} onChange={(e) => emit(h12, +e.target.value, ap)}>
          {Array.from({ length: 60 }, (_, i) => i).map((x) => <option key={x} value={x}>{pad(x)}</option>)}
        </select>
        <select value={ap} onChange={(e) => emit(h12, m, e.target.value)}>
          <option>AM</option><option>PM</option>
        </select>
      </div>
    </div>
  );
}
