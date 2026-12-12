import React, { useEffect, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import axios from 'axios';
import './GenerateQRCode.css';

const StudentWiseQR = () => {
  const [students, setStudents] = useState([]);
  const [inputId, setInputId] = useState(''); // State for input student ID
  const [generatedQRCode, setGeneratedQRCode] = useState(''); // State for generated QR code

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const res = await axios.get(`http://${window.location.hostname}:5000/students`);
        console.log(res.data); // Check the response data
        setStudents(res.data);
      } catch (err) {
        console.error('Failed to load students:', err);
      }
    };

    fetchStudents();
  }, []);

  const handleInputChange = (e) => {
    setInputId(e.target.value); // Update inputId state
  };

  const handleGenerateQRCode = () => {
    setGeneratedQRCode(inputId); // Set the generated QR code value
  };

  return (
    <div className="qr-container2">
      <div className="input-section">
        <input
          type="text"
          placeholder="Enter Student ID"
          value={inputId}
          onChange={handleInputChange}
          className="input-field"
        />
        <button className="generate-btn" onClick={handleGenerateQRCode}>
          Generate QR Code
        </button>
      </div>

      {generatedQRCode && (
        <div className="qr-output">
          <h4>Generated QR Code for ID: {generatedQRCode}</h4>
          <QRCodeCanvas value={generatedQRCode} size={200} />
        </div>
      )}
    </div>

  );
};

export default StudentWiseQR;