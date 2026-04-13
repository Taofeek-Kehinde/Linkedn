import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export const EndShow: React.FC = () => {
  const navigate = useNavigate();
  const { setCurrentShow, setCurrentAttendee, setCurrentUser } = useApp();

  const handleBackToHome = () => {
    setCurrentShow(null);
    setCurrentAttendee(null);
    setCurrentUser(null);
    localStorage.removeItem('currentShow');
    localStorage.removeItem('currentAttendee');
    localStorage.removeItem('currentUser');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
        <div className="mb-6">
          <svg className="w-24 h-24 text-gray-400 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h1 className="text-3xl font-bold mb-4">SHOW HAS ENDED</h1>
        <p className="text-gray-600 mb-8">Thank you for being part of the show!</p>
        <button
          onClick={handleBackToHome}
          className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};