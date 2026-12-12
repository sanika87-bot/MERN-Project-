import React, { useEffect, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import axios from 'axios';
import './GenerateQRCode.css';

const GenerateQRCode = () => {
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
    <div className="qr-container">
    
    

     

      <div className="qr-list">
        {students.map((student) => (
          <div key={student['Student ID']} className="qr-card">
            <h4>{student.Name}</h4>
            <QRCodeCanvas value={`${student['Student ID']}`} size={200} />
            <p>ID: {student['Student ID']}</p>
          </div>
        ))}
      </div>

    </div>
  );
};

export default GenerateQRCode;