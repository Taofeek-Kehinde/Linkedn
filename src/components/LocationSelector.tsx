import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { FaMapMarkerAlt, FaChevronRight, FaPlus, FaCheck } from 'react-icons/fa';

export const LocationSelector: React.FC = () => {
  const [selectedLocation, setSelectedLocation] = useState('');
  const [customLocation, setCustomLocation] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [userName, setUserName] = useState('');
  const navigate = useNavigate();
  const { currentShow, currentUser, setCurrentUser, setCurrentAttendee, loadShowData } = useApp();

  // Get selfie from localStorage
  const selfieDataUrl = localStorage.getItem('tempSelfie');

  useEffect(() => {
    if (!currentUser) {
      setShowAuth(true);
    }
  }, [currentUser, currentShow, selfieDataUrl]);

  // Get the actual location from the show created in admin panel
  const getLocationOptions = () => {
    if (!currentShow) return [];
    
    const adminLocation = currentShow.location;
    
    if (currentShow.isVirtual) {
      return [
        adminLocation || 'Online Event',
        'Virtual Room',
        'Remote Access'
      ];
    }
    
    return [
      `${adminLocation} - Main Stage`,
      `${adminLocation} - VIP Area`,
      `${adminLocation} - Backstage`,
      `${adminLocation} - Balcony`,
      `${adminLocation} - Front Row`
    ];
  };

  const locationOptions = getLocationOptions();

  const handleLocationSelect = (location: string) => {
    setSelectedLocation(location);
    setShowCustom(false);
  };

  const handleAuthAndJoin = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      alert('Please enter a valid phone number');
      return;
    }

    setIsJoining(true);
    
    try {
      const { user, token } = await api.authWithPhone(phoneNumber, userName || undefined);
      setCurrentUser(user);
      await joinShow();
    } catch (error) {
      console.error('Failed to create user:', error);
      alert('Failed to create user. Please try again.');
      setIsJoining(false);
    }
  };

  const joinShow = async () => {
    const finalLocation = showCustom ? customLocation : selectedLocation;
    
    if (!finalLocation) {
      alert('Please select a location');
      setIsJoining(false);
      return;
    }
    
    if (!selfieDataUrl) {
      alert('Selfie not found. Please go back and take a selfie.');
      navigate('/selfie');
      return;
    }
    
    try {
      const blob = await (await fetch(selfieDataUrl)).blob();
      const selfieFile = new File([blob], 'selfie.jpg', { type: 'image/jpeg' });
      
      const { attendeeId, sessionToken } = await api.joinShow(
        currentShow!.id,
        currentUser!.id,
        finalLocation,
        selfieFile
      );
      
      localStorage.setItem(`session_${currentShow!.id}_${currentUser!.id}`, sessionToken);
      localStorage.setItem('currentAttendeeId', attendeeId);
      
      await loadShowData(currentShow!.id);  // Now loads attendees too
      
      localStorage.removeItem('tempSelfie');
      navigate('/show');
    } catch (error) {
      console.error('Failed to join show:', error);
      alert('Failed to join show. Please try again.');
    } finally {
      setIsJoining(false);
    }
  };

  const handleJoinShow = async () => {
    const finalLocation = showCustom ? customLocation : selectedLocation;
    
    if (!finalLocation) {
      alert('Please select a location');
      return;
    }
    
    if (!currentUser) {
      setShowAuth(true);
      return;
    }
    
    setIsJoining(true);
    await joinShow();
  };

  // Auth Modal
  if (showAuth) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '1.5rem',
          padding: '2rem',
          maxWidth: '28rem',
          width: '100%',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
        }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', textAlign: 'center', marginBottom: '1rem' }}>
            Don't lose this connection
          </h2>
          <p style={{ color: '#6b7280', textAlign: 'center', marginBottom: '1.5rem' }}>
            Sign in to save your session and continue chatting
          </p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Your name (optional)"
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.75rem',
                fontSize: '1rem',
                outline: 'none'
              }}
            />
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="Phone number *"
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.75rem',
                fontSize: '1rem',
                outline: 'none'
              }}
            />
            <button
              onClick={handleAuthAndJoin}
              disabled={isJoining || !phoneNumber}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                padding: '0.75rem',
                borderRadius: '0.75rem',
                fontWeight: '600',
                border: 'none',
                cursor: isJoining || !phoneNumber ? 'not-allowed' : 'pointer',
                opacity: isJoining || !phoneNumber ? 0.5 : 1
              }}
            >
              {isJoining ? 'Joining Show...' : 'Continue'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '2rem',
        padding: '2rem',
        maxWidth: '400px',
        width: '100%',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        textAlign: 'center'
      }}>
        <h1 style={{ 
          fontSize: '1.5rem', 
          fontWeight: 'bold', 
          marginBottom: '0.5rem',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          Where are you linking up?
        </h1>
        <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
          Tap to select your linkup spot
        </p>

        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '0.75rem', 
          marginBottom: '1.5rem',
          maxHeight: '350px',
          overflowY: 'auto'
        }}>
          {locationOptions.map((location) => (
            <button
              key={location}
              onClick={() => handleLocationSelect(location)}
              style={{
                width: '100%',
                padding: '1rem',
                borderRadius: '1rem',
                border: `2px solid ${selectedLocation === location && !showCustom ? '#667eea' : '#e5e7eb'}`,
                backgroundColor: selectedLocation === location && !showCustom ? '#f3f4ff' : 'white',
                color: '#374151',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}
            >
              <FaMapMarkerAlt style={{ 
                color: selectedLocation === location && !showCustom ? '#667eea' : '#9ca3af',
                fontSize: '1.1rem'
              }} />
              <span style={{ flex: 1, fontSize: '0.9rem' }}>{location}</span>
              {selectedLocation === location && !showCustom && (
                <FaCheck style={{ color: '#667eea', fontSize: '0.9rem' }} />
              )}
            </button>
          ))}
          
          <button
            onClick={() => {
              setShowCustom(!showCustom);
              setSelectedLocation('');
            }}
            style={{
              width: '100%',
              padding: '1rem',
              borderRadius: '1rem',
              border: `2px solid ${showCustom ? '#667eea' : '#e5e7eb'}`,
              backgroundColor: showCustom ? '#f3f4ff' : 'white',
              color: '#374151',
              textAlign: 'left',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}
          >
            <FaPlus style={{ 
              color: showCustom ? '#667eea' : '#9ca3af',
              fontSize: '1.1rem'
            }} />
            <span style={{ flex: 1, fontSize: '0.9rem' }}>Other (Custom location)</span>
            {showCustom && <FaCheck style={{ color: '#667eea', fontSize: '0.9rem' }} />}
          </button>
          
          {showCustom && (
            <input
              type="text"
              value={customLocation}
              onChange={(e) => setCustomLocation(e.target.value)}
              placeholder="Enter your location"
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                border: '2px solid #e5e7eb',
                borderRadius: '1rem',
                fontSize: '0.9rem',
                outline: 'none',
                marginTop: '0.25rem'
              }}
              autoFocus
            />
          )}
        </div>

        <button
          onClick={handleJoinShow}
          disabled={(!selectedLocation && !(showCustom && customLocation)) || isJoining}
          style={{
            width: '100%',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            padding: '1rem',
            borderRadius: '1rem',
            fontWeight: '600',
            fontSize: '1rem',
            border: 'none',
            cursor: (!selectedLocation && !(showCustom && customLocation)) || isJoining ? 'not-allowed' : 'pointer',
            opacity: (!selectedLocation && !(showCustom && customLocation)) || isJoining ? 0.5 : 1,
            transition: 'all 0.3s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
          onMouseEnter={(e) => {
            if ((selectedLocation || (showCustom && customLocation)) && !isJoining) {
              e.currentTarget.style.transform = 'translateY(-2px)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          JOIN THE MOMENT <FaChevronRight style={{ fontSize: '0.9rem' }} />
        </button>

        <p style={{ 
          marginTop: '1rem', 
          fontSize: '0.7rem', 
          color: '#9ca3af',
          textAlign: 'center'
        }}>
          (LINKUP live with others in the SHOW)
        </p>
      </div>
    </div>
  );
};