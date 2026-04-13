import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { FaTimes, FaPaperPlane, FaFilter, FaEye } from 'react-icons/fa';

declare global {
  interface Window {
    google: any;
  }
}

export const ShowInterface: React.FC = () => {
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [authMethod, setAuthMethod] = useState<'google' | 'phone' | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [userName, setUserName] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [showPeepIn, setShowPeepIn] = useState(false);
  const [otherShows, setOtherShows] = useState<any[]>([]);
  const [selectedFilterLocation, setSelectedFilterLocation] = useState('');
const [userSelfie, setUserSelfie] = useState<string>('');
  const [featuredAttendee, setFeaturedAttendee] = useState<any>(null);
  const navigate = useNavigate();
  const {
    currentShow,
    currentUser,
    attendees,
    timeRemaining,
    showStatus,
    setCurrentUser,
    loadShowData,
  } = useApp();

  useEffect(() => {
    if (!currentShow) {
      navigate('/');
      return;
    }
    if (showStatus === 'ended') {
      navigate('/ended');
      return;
    }
    
    // Always refresh data on mount/refresh
    loadShowData(currentShow.id).catch(console.error);
    
  }, [currentShow, loadShowData, navigate, showStatus]); // End first useEffect

  // Update featured attendee when attendees change
  useEffect(() => {
    const featured = attendees.find(a => a.selfie);
    if (featured) {
      const selfieUrl = `http://localhost:5000${featured.selfie}?t=${Date.now()}`;
      console.log('Featured attendee image URL:', selfieUrl);
      setUserSelfie(selfieUrl);
      setFeaturedAttendee(featured);
    }
  }, [attendees]);

  useEffect(() => {
    console.log('Attendees count:', attendees.length, 'with selfies:', attendees.filter(a => a.selfie).length);
    attendees.forEach(a => {
      if (a.selfie) console.log('Attendee', a.id, 'selfie path:', a.selfie);
    });
  }, [attendees]);

  const handlePeepIn = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/shows');
      const allShows = await response.json();
      
      if (!Array.isArray(allShows)) {
        console.error('Invalid response from server:', allShows);
        setOtherShows([]);
        setShowPeepIn(true);
        return;
      }
      
      const liveShows = allShows.filter((show: any) => 
        show.id !== currentShow?.id && 
        new Date(show.expiry_time) > new Date()
      );
      
      const showsWithCounts = await Promise.all(liveShows.map(async (show: any) => {
        try {
          const attendeesRes = await fetch(`http://localhost:5000/api/shows/${show.id}/attendees`);
          const attendeesList = await attendeesRes.json();
          return {
            ...show,
            attendeeCount: Array.isArray(attendeesList) ? attendeesList.length : 0
          };
        } catch (err) {
          return {
            ...show,
            attendeeCount: 0
          };
        }
      }));
      
      setOtherShows(showsWithCounts);
      setShowPeepIn(true);
    } catch (error) {
      console.error('Failed to fetch other shows:', error);
      setOtherShows([]);
      setShowPeepIn(true);
    }
  };

  const handleFilter = () => {
    setShowFilter(true);
  };

  const handleMessageIcon = () => {
    if (!currentUser) {
      setShowAuthPrompt(true);
      return;
    }
    navigate(`/chat?showId=${currentShow?.id}`);
  };

  const handleGoogleAuth = async () => {
    if (window.google) {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID || '',
        scope: 'email profile',
        callback: async (response: any) => {
          const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${response.access_token}` }
          });
          const userInfo = await userInfoResponse.json();
          
          const { user } = await api.authWithGoogle(
            userInfo.email,
            userInfo.name,
            userInfo.picture
          );
          
          setCurrentUser(user);
          setShowAuthPrompt(false);
          
          if (currentShow) {
            await loadShowData(currentShow.id);
          }
        },
      });
      client.requestAccessToken();
    } else {
      alert('Google Sign-In not available. Please use phone authentication.');
    }
  };

  const handlePhoneAuth = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      alert('Please enter a valid phone number');
      return;
    }
    
    const { user } = await api.authWithPhone(phoneNumber, userName || undefined);
    setCurrentUser(user);
    setShowAuthPrompt(false);
    setAuthMethod(null);
    
    if (currentShow) {
      await loadShowData(currentShow.id);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const uniqueLocations = [...new Set(attendees.map(a => a.location).filter(Boolean))];

  if (showAuthPrompt) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.8)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem'
      }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '1.5rem',
          padding: '2rem',
          maxWidth: '400px',
          width: '100%'
        }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem', textAlign: 'center' }}>
            Don't lose this connection
          </h2>
          <p style={{ color: '#6b7280', textAlign: 'center', marginBottom: '1.5rem' }}>
            Sign in to save your session and continue chatting
          </p>
          
          {!authMethod ? (
            <>
              <button
                onClick={() => setAuthMethod('google')}
                style={{
                  width: '100%',
                  backgroundColor: 'white',
                  border: '1px solid #d1d5db',
                  color: '#374151',
                  padding: '0.75rem',
                  borderRadius: '0.75rem',
                  fontWeight: '600',
                  marginBottom: '0.75rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>
              <button
                onClick={() => setAuthMethod('phone')}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: '0.75rem',
                  borderRadius: '0.75rem',
                  fontWeight: '600',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Continue with Phone
              </button>
            </>
          ) : authMethod === 'phone' ? (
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
                placeholder="Phone number"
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
                onClick={handlePhoneAuth}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: '0.75rem',
                  borderRadius: '0.75rem',
                  fontWeight: '600',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Verify & Continue
              </button>
              <button
                onClick={() => setAuthMethod(null)}
                style={{
                  width: '100%',
                  color: '#6b7280',
                  padding: '0.5rem',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Back
              </button>
            </div>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <div style={{ marginBottom: '1rem' }}>Redirecting to Google...</div>
              <button
                onClick={handleGoogleAuth}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: '0.75rem',
                  borderRadius: '0.75rem',
                  fontWeight: '600',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Continue with Google
              </button>
              <button
                onClick={() => setAuthMethod(null)}
                style={{
                  width: '100%',
                  color: '#6b7280',
                  padding: '0.5rem',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  marginTop: '0.5rem'
                }}
              >
                Back
              </button>
            </div>
          )}
          
          <button
            onClick={() => setShowAuthPrompt(false)}
            style={{
              width: '100%',
              color: '#6b7280',
              padding: '0.5rem',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              marginTop: '1rem'
            }}
          >
            Maybe later
          </button>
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
      width: '100%',
      height: '100%',
      backgroundColor: '#1a1a2e',
      backgroundImage: userSelfie ? `url(${userSelfie})` : 'none',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      overflow: 'hidden'
    }}>
      {/* Dark Overlay */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
backgroundColor: 'rgba(0,0,0,0.3)',
        zIndex: 1
      }} />

      {/* Content */}
      <div style={{ 
        position: 'relative', 
        zIndex: 2, 
        padding: '20px 16px',
        width: '100%',
        height: '100%',
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box'
      }}>
        {/* Top Section - PEEPIN, ENDS IN, FILTER */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <button
            onClick={handlePeepIn}
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255,255,255,0.2)',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              fontSize: '10px',
              backdropFilter: 'blur(10px)'
            }}
          >
            <FaEye size={22} />
            <span style={{ fontSize: '10px', marginTop: '4px' }}>PEEPIN</span>
          </button>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.8)' }}>ENDS IN</div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'white', fontFamily: 'monospace' }}>{formatTime(timeRemaining)}</div>
          </div>

          <button
            onClick={handleFilter}
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255,255,255,0.2)',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              fontSize: '10px',
              backdropFilter: 'blur(10px)'
            }}
          >
            <FaFilter size={22} />
            <span style={{ fontSize: '10px', marginTop: '4px' }}>FILTER</span>
          </button>
        </div>

        {/* Event Name and Location */}
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: 'white', marginBottom: '8px', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>{currentShow?.name}</h1>
          <p style={{ fontSize: '16px', color: 'rgba(255,255,255,0.9)', textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>{currentShow?.location}</p>
        </div>

        {/* Featured Profile in the Middle */}
        {featuredAttendee && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            margin: '2rem 0',
            animation: 'fadeInUp 0.8s ease-out'
          }}>
            <div style={{
              width: '300px',
              height: '300px',
              borderRadius: '50%',
              overflow: 'hidden',
              border: '8px solid rgba(255,255,255,0.9)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
              backgroundColor: '#8b5cf6',
              position: 'relative'
            }}>
              <img
                src={userSelfie}
                alt="Featured Profile"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transition: 'opacity 0.3s ease'
                }}
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  if (target.parentElement) {
                    target.parentElement.innerHTML = '<div style="width:100%;height:100%;background:linear-gradient(135deg,#8b5cf6,#3b82f6);display:flex;align-items:center;justify-content:center;color:white;font-size:48px;font-weight:bold;">★</div>';
                  }
                }}
              />
            </div>
            <div style={{ marginTop: '1rem' }}>
              <span style={{ fontSize: '20px', color: 'white', fontWeight: 'bold', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
                {featuredAttendee.name?.split(' ')[0] || 'VIP'}
              </span>
            </div>
          </div>
        )}

        {/* Bottom Section - X Button, User List, Message Icon */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            {/* X Button - Red Circle */}
            <button
              onClick={() => navigate('/')}
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#ef4444',
                border: 'none',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 6px rgba(0,0,0,0.3)',
                flexShrink: 0
              }}
            >
              <FaTimes size={26} />
            </button>

            {/* Users List - Horizontal Scroll */}
            <div style={{
              flex: 1,
              display: 'flex',
              gap: '12px',
              overflowX: 'auto',
              padding: '8px 0',
              scrollbarWidth: 'thin'
            }}>
              {attendees.map((attendee) => {
                const imageUrl = attendee.selfie ? `http://localhost:5000${attendee.selfie}?t=${Date.now()}` : null;
                console.log('Attendee image URL:', imageUrl);
                return (
                  <div key={attendee.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                    <div style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: '3px solid white',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                      backgroundColor: '#8b5cf6'
                    }}>
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={attendee.name || 'User'}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                          onError={(e) => {
                            console.error('Image load failed for attendee', attendee.id, imageUrl);
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            if (target.parentElement) {
                              target.parentElement.style.backgroundColor = '#8b5cf6';
                              target.parentElement.style.display = 'flex';
                              target.parentElement.style.alignItems = 'center';
                              target.parentElement.style.justifyContent = 'center';
                              target.parentElement.style.color = 'white';
                              target.parentElement.style.fontSize = '28px';
                              target.parentElement.style.fontWeight = 'bold';
                              target.parentElement.textContent = (attendee.name || 'U').charAt(0).toUpperCase();
                            }
                          }}
                        />
                      ) : (
                        <div style={{
                          width: '100%',
                          height: '100%',
                          backgroundColor: '#8b5cf6',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontSize: '28px',
                          fontWeight: 'bold'
                        }}>
                          {(attendee.name || 'U').charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <span style={{ fontSize: '12px', color: 'white', marginTop: '6px', textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>{attendee.name?.split(' ')[0] || 'User'}</span>
                  </div>
                );
              })}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255,255,255,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '3px solid white'
                }}>
                  <span style={{ fontSize: '24px', color: 'white' }}>{attendees.length}</span>
                </div>
                <span style={{ fontSize: '12px', color: 'white', marginTop: '6px', textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>here now</span>
              </div>
            </div>

            {/* Message Icon - Green Circle */}
            <button
              onClick={handleMessageIcon}
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#10b981',
                border: 'none',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 6px rgba(0,0,0,0.3)',
                position: 'relative',
                flexShrink: 0
              }}
            >
              <FaPaperPlane size={24} />
              {attendees.filter(a => a.userId !== currentUser?.id).length > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  backgroundColor: '#ef4444',
                  color: 'white',
                  fontSize: '11px',
                  borderRadius: '50%',
                  width: '20px',
                  height: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {attendees.filter(a => a.userId !== currentUser?.id).length}
                </span>
              )}
            </button>
          </div>

          {/* Attendees Count */}
          <div style={{ textAlign: 'center', marginTop: '12px' }}>
            <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)', textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>{attendees.length} people here now</span>
          </div>
        </div>
      </div>

      {/* Filter Modal */}
      {showFilter && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '1.5rem',
            padding: '1.5rem',
            maxWidth: '350px',
            width: '100%'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Filter by Location</h3>
              <button onClick={() => setShowFilter(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <button
                onClick={() => { setSelectedFilterLocation(''); setShowFilter(false); }}
                style={{
                  padding: '0.75rem',
                  borderRadius: '0.75rem',
                  border: '1px solid #e5e7eb',
                  backgroundColor: !selectedFilterLocation ? '#f3f4ff' : 'white',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                All Locations
              </button>
              {uniqueLocations.map(loc => (
                <button
                  key={loc}
                  onClick={() => { setSelectedFilterLocation(loc); setShowFilter(false); }}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '0.75rem',
                    border: '1px solid #e5e7eb',
                    backgroundColor: selectedFilterLocation === loc ? '#f3f4ff' : 'white',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Peep In Modal */}
      {showPeepIn && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '1.5rem',
            padding: '1.5rem',
            maxWidth: '400px',
            width: '100%',
            maxHeight: '80%',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Other Live Shows</h3>
              <button onClick={() => setShowPeepIn(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
            </div>
            {otherShows.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#6b7280', padding: '2rem' }}>No other live shows at the moment</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {otherShows.map((show) => (
                  <div key={show.id} style={{
                    padding: '1rem',
                    borderRadius: '1rem',
                    border: '1px solid #e5e7eb',
                    backgroundColor: '#f9fafb'
                  }}>
                    <h4 style={{ fontWeight: 'bold', marginBottom: '0.25rem' }}>{show.name}</h4>
                    <p style={{ fontSize: '0.8rem', color: '#6b7280' }}>{show.location}</p>
                    <p style={{ fontSize: '0.75rem', color: '#8b5cf6' }}>{show.attendeeCount} people here</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};