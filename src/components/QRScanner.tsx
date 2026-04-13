import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

export const QRScanner: React.FC = () => {
  const [showIdInput, setShowIdInput] = useState('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isZooming, setIsZooming] = useState(false);
  const navigate = useNavigate();
  const { setCurrentShow, currentUser } = useApp();

  // Default show QR code
  const defaultShowId = "CandyClassy_LIVE2024";
  const qrCodeImage = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`http://localhost:3000/join/${defaultShowId}`)}`;

  // Array of background images
  const backgroundImages = [
    '/home_bg.jpeg',
    '/home2_bg.jpeg',
    '/home3_bg.jpeg'
  ];

  // Auto-change background image every 3 seconds with zoom out effect
  useEffect(() => {
    const interval = setInterval(() => {
      setIsZooming(true);
      setTimeout(() => {
        setCurrentImageIndex((prevIndex) => (prevIndex + 1) % backgroundImages.length);
        setIsZooming(false);
      }, 500);
    }, 3500);
    return () => clearInterval(interval);
  }, [backgroundImages.length]);

  const handleJoinShow = async () => {
    if (!showIdInput.trim()) {
      setError('Please enter a show ID');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const show = await api.getShow(showIdInput);
      
      const now = new Date();
      const scheduledTime = new Date(show.scheduledTime);
      const expiryTime = new Date(show.expiryTime);
      
      if (now < scheduledTime) {
        setError(`SHOW STARTS BY ${scheduledTime.toLocaleString()}`);
        setLoading(false);
        return;
      }
      
      if (now > expiryTime) {
        setError('SHOW HAS ENDED');
        setLoading(false);
        return;
      }
      
      setCurrentShow(show);
      localStorage.setItem('currentShow', JSON.stringify(show));
      
      const sessionToken = localStorage.getItem(`session_${show.id}_${currentUser?.id}`);
      if (sessionToken && currentUser) {
        try {
          const { hasSession } = await api.checkPreviousSession(sessionToken, show.id, currentUser.id);
          if (hasSession) {
            navigate('/selfie?continue=true');
            return;
          }
        } catch (err) {
          console.error('Session check failed:', err);
        }
      }
      
      navigate('/selfie');
    } catch (err) {
      console.error('Failed to fetch show:', err);
      setError('Show not found. Please check the show ID and make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const animationStyles = `
    @keyframes zoomOut {
      0% { transform: scale(1); }
      100% { transform: scale(1.1); }
    }
    @keyframes zoomIn {
      0% { transform: scale(1.1); }
      100% { transform: scale(1); }
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
  `;

  return (
    <>
      <style>{animationStyles}</style>
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        height: '100%',
        overflow: 'hidden'
      }}>
        {/* Animated Background Image */}
        <div
          style={{
            position: 'absolute',
            top: '-10%',
            left: '-10%',
            right: '-10%',
            bottom: '-10%',
            width: '120%',
            height: '120%',
            backgroundImage: `url(${backgroundImages[currentImageIndex]})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            animation: isZooming ? 'zoomOut 0.5s ease-in-out' : 'zoomIn 0.5s ease-in-out',
            transition: 'background-image 0.3s ease-in-out'
          }}
        />
        
        {/* Dark overlay for better readability */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          zIndex: 1,
          backdropFilter: 'blur(2px)'
        }} />
        
        {/* Image Indicators */}
        <div style={{
          position: 'absolute',
          bottom: '1rem',
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          gap: '0.5rem',
          zIndex: 3
        }}>
          {backgroundImages.map((_, index) => (
            <div
              key={index}
              style={{
                width: currentImageIndex === index ? '1.5rem' : '0.5rem',
                height: '0.5rem',
                borderRadius: '0.5rem',
                backgroundColor: currentImageIndex === index ? 'white' : 'rgba(255, 255, 255, 0.5)',
                transition: 'all 0.3s ease'
              }}
            />
          ))}
        </div>
        
        {/* Centered Card - Fixed for equal sides */}
        <div style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%'
        }}>
          <div style={{
            background: 'transparent',
            borderRadius: '1.5rem',
            padding: '1.25rem',
            width: 'calc(100% - 2rem)',
            maxWidth: '380px',
            margin: 0,
            boxShadow: `
  0 40px 80px rgba(0, 0, 0, 0.6),
  0 20px 40px rgba(0, 0, 0, 0.4),
  0 0 0 1px rgba(255, 255, 255, 0.2),
  0 0 30px rgba(139, 92, 246, 0.4)
`,
            animation: 'fadeIn 0.5s ease-in-out'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '0.75rem' }}>
              <h1 style={{ 
                fontSize: '1.5rem', 
                fontWeight: 'bold', 
                color: 'white',
                textShadow: '0 2px 10px rgba(0,0,0,0.3)',
                marginBottom: '0.25rem'
              }}>
                Join Show
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.75rem' }}>
                Scan QR code or enter code
              </p>
            </div>

            {/* QR Code Display */}
            <div style={{
              marginBottom: '0.75rem',
              textAlign: 'center'
            }}>
              <div style={{
                display: 'inline-block',
                background: 'white',
                padding: '0.5rem',
                borderRadius: '0.75rem',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)'
              }}>
                <img 
                  src={qrCodeImage}
                  alt="QR Code"
                  style={{
                    width: '120px',
                    height: '120px',
                    display: 'block'
                  }}
                />
              </div>
              <div style={{ marginTop: '0.5rem' }}>
                <code style={{
                  background: 'rgba(0,0,0,0.5)',
                  padding: '0.3rem 0.6rem',
                  borderRadius: '0.5rem',
                  fontSize: '0.7rem',
                  color: 'white',
                  display: 'inline-block',
                  backdropFilter: 'blur(5px)'
                }}>
                  {defaultShowId}
                </code>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginBottom: '0.5rem' }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem' }}>━━━━━━━━━━━━━━━━━━━━</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <input
                type="text"
                value={showIdInput}
                onChange={(e) => setShowIdInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleJoinShow()}
                placeholder="Enter show code"
                style={{
                  width: '100%',
                  padding: '0.6rem',
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderRadius: '0.75rem',
                  fontSize: '0.85rem',
                  outline: 'none',
                  transition: 'all 0.3s',
                  backgroundColor: 'rgba(255,255,255,0.9)',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#9333ea';
                  e.target.style.boxShadow = '0 0 0 3px rgba(147, 51, 234, 0.2)';
                  e.target.style.backgroundColor = 'white';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'rgba(255,255,255,0.3)';
                  e.target.style.boxShadow = 'none';
                  e.target.style.backgroundColor = 'rgba(255,255,255,0.9)';
                }}
              />
              
              <button
                onClick={handleJoinShow}
                disabled={loading || !showIdInput.trim()}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: '0.6rem',
                  borderRadius: '0.75rem',
                  fontWeight: '600',
                  fontSize: '0.85rem',
                  border: 'none',
                  cursor: loading || !showIdInput.trim() ? 'not-allowed' : 'pointer',
                  opacity: loading || !showIdInput.trim() ? 0.6 : 1,
                  transition: 'transform 0.2s, opacity 0.2s',
                  boxSizing: 'border-box'
                }}
                onMouseEnter={(e) => {
                  if (!loading && showIdInput.trim()) {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                {loading ? 'Joining...' : 'Join Show'}
              </button>
              
              {error && (
                <div style={{
                  backgroundColor: 'rgba(254, 226, 226, 0.9)',
                  border: '1px solid #ef4444',
                  color: '#dc2626',
                  padding: '0.5rem',
                  borderRadius: '0.5rem',
                  fontSize: '0.7rem',
                  backdropFilter: 'blur(5px)',
                  textAlign: 'center'
                }}>
                  {error}
                </div>
              )}
            </div>

            <div style={{ marginTop: '0.5rem', textAlign: 'center' }}>
              <p style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.6)' }}>
                Example: Candy_ABC123, Party_XYZ789
              </p>
            </div>

            {/* Divider */}
            <div style={{
              margin: '0.6rem 0',
              borderTop: '1px solid rgba(255,255,255,0.3)',
              position: 'relative'
            }}>
              <span style={{
                position: 'absolute',
                top: '-0.45rem',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'transparent',
                padding: '0 0.5rem',
                color: 'rgba(255,255,255,0.6)',
                fontSize: '0.65rem'
              }}>
                or
              </span>
            </div>

            {/* Admin Button */}
            <button
              onClick={() => navigate('/admin')}
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.2)',
                color: 'white',
                padding: '0.5rem',
                borderRadius: '0.75rem',
                fontWeight: '600',
                fontSize: '0.85rem',
                border: '2px solid rgba(255,255,255,0.3)',
                cursor: 'pointer',
                transition: 'all 0.3s',
                backdropFilter: 'blur(5px)',
                boxSizing: 'border-box'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
                e.currentTarget.style.borderColor = 'transparent';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.2)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              🎭 Admin Dashboard
            </button>
          </div>
        </div>
      </div>
    </>
  );
};