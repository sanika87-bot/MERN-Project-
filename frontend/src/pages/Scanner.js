import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { api, errMsg } from '../api';

export default function Scanner() {
  const [result, setResult] = useState(null);
  const [log, setLog] = useState([]);
  const [camErr, setCamErr] = useState('');
  const busy = useRef(false);

  useEffect(() => {
    const scanner = new Html5Qrcode('reader');
    const started = scanner
      .start({ facingMode: 'environment' }, { fps: 10, qrbox: 250 }, async (text) => {
        if (busy.current) return;
        busy.current = true;
        try {
          const { data } = await api.post('/attendance/mark', { token: text });
          setResult({ ok: true, text: data.message });
          setLog((l) => [{ t: new Date().toLocaleTimeString(), text: data.message }, ...l].slice(0, 10));
        } catch (e) { setResult({ ok: false, text: errMsg(e) }); }
        setTimeout(() => { busy.current = false; }, 2500);
      })
      .catch(() => setCamErr('Could not open the camera. Allow camera access (works on localhost or HTTPS only).'));

    return () => { started.then(() => scanner.stop()).then(() => scanner.clear()).catch(() => {}); };
  }, []);

  return (
    <>
      <h1>Scan QR</h1>
      <p className="muted">Scan the QR shown on a student's phone. Only QR codes valid for the current lecture are accepted.</p>
      <div className="card scanner">
        <div id="reader" />
        {camErr && <div className="alert err">{camErr}</div>}
        {result && <div className={`alert ${result.ok ? 'ok' : 'err'}`}>{result.text}</div>}
      </div>
      {log.length > 0 && (
        <div className="card">
          <h3>Recently marked</h3>
          {log.map((l, i) => <div key={i} className="log"><span className="muted">{l.t}</span> {l.text}</div>)}
        </div>
      )}
    </>
  );
}
