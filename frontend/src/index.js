import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles.css';
import App from './App';

// StrictMode is intentionally off: it double-starts the camera scanner in development.
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
