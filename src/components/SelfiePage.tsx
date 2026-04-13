import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { FaCamera, FaRedoAlt, FaCheckCircle, FaSyncAlt, FaArrowLeft } from 'react-icons/fa';
import { MdCameraswitch, MdPhotoCamera } from 'react-icons/md';
import { BiCamera, BiRefresh } from 'react-icons/bi';

export const SelfiePage: React.FC = () => {
  const [selfie, setSelfie] = useState<string>('');
  const [cameraActive, setCameraActive] = useState(true);
  const [error, setError] = useState<string>('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isZooming, setIsZooming] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const navigate = useNavigate();
  const { currentShow } = useApp();
  const [searchParams] = useSearchParams();
  const isContinue = searchParams.get('continue') === 'true';

  // Array of party background images
  const backgroundImages = [
    '/party1.jpeg',
    '/party2.jpeg',
    '/party3.jpeg',
    '/party4.jpeg'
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

  useEffect(() => {
    if (!currentShow) {
      navigate('/');
      return;
    }
    startCamera();
    
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [currentShow, navigate]);

  const startCamera = async () => {
    try {
      setError('');
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user' } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Unable to access camera. Please check permissions.');
    }
  };

  const takeSelfie = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context?.drawImage(videoRef.current, 0, 0);
      const selfieData = canvasRef.current.toDataURL('image/jpeg');
      setSelfie(selfieData);
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      setCameraActive(false);
    }
  };

  const retakeSelfie = async () => {
    setSelfie('');
    await startCamera();
  };

  const continueToLocation = () => {
    if (!selfie) {
      setError('Please take a selfie first');
      return;
    }
    
    localStorage.setItem('tempSelfie', selfie);
    navigate('/location');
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
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes cameraShutter {
      0% { transform: scale(1); opacity: 1; }
      50% { transform: scale(0.95); opacity: 0.8; }
      100% { transform: scale(1); opacity: 1; }
    }
  `;

  if (!currentShow) {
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
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(10px)',
          borderRadius: '2rem',
          padding: '2rem',
          maxWidth: '28rem',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
        }}>
          <h2 style={{ color: '#dc2626', marginBottom: '1rem' }}>Error: No Show Found</h2>
          <p style={{ color: 'white' }}>Please go back and enter a valid show ID.</p>
          <button
            onClick={() => navigate('/')}
            style={{
              marginTop: '1rem',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              padding: '0.75rem 1.5rem',
              borderRadius: '1rem',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem'
            }}
          >
            <FaArrowLeft /> Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{animationStyles}</style>
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden'
      }}>
        {/* Animated Background Image */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100%',
            height: '100%',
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
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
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
        
        {/* Centered Transparent Main Card */}
        <div style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          padding: '1rem',
          boxSizing: 'border-box'
        }}>
          <div style={{
            background: 'transparent',
            borderRadius: '2rem',
            padding: '1.5rem',
            width: '100%',
            maxWidth: '420px',
            margin: '0 auto',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.1)',
            animation: 'fadeIn 0.5s ease-out'
          }}>
            {/* Title Section */}
            <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
              <h1 style={{ 
                fontSize: '2rem', 
                fontWeight: 'bold', 
                color: 'white',
                textShadow: '0 2px 10px rgba(0,0,0,0.3)',
                marginBottom: '0.25rem',
                letterSpacing: '-0.02em'
              }}>
                LINK UP
              </h1>
              <p style={{ 
                color: 'rgba(255,255,255,0.9)', 
                fontSize: '0.85rem',
                fontWeight: '500'
              }}>
                in the moment
              </p>
            </div>

            {/* Camera/Preview Section - Circular */}
            <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
              {cameraActive && !selfie && (
                <div style={{ textAlign: 'center', width: '100%' }}>
                  <div style={{
                    position: 'relative',
                    width: '250px',
                    height: '250px',
                    margin: '0 auto',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    marginBottom: '1rem',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                    border: '3px solid rgba(255,255,255,0.3)'
                  }}>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        backgroundColor: '#000',
                        transform: 'scaleX(-1)'
                      }}
                    />
                    <div style={{
                      position: 'absolute',
                      bottom: '0.5rem',
                      left: 0,
                      right: 0,
                      textAlign: 'center'
                    }}>
                      <div style={{
                        display: 'inline-block',
                        backgroundColor: 'rgba(0,0,0,0.6)',
                        backdropFilter: 'blur(10px)',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '2rem',
                        color: 'white',
                        fontSize: '0.7rem',
                        // display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}>
                        <BiCamera /> Look at the camera
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={takeSelfie}
                    style={{
                      width: '100%',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      padding: '0.75rem',
                      borderRadius: '2rem',
                      fontWeight: '600',
                      fontSize: '0.9rem',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                      boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.4)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.3)';
                    }}
                  >
                    <MdPhotoCamera /> TAKE A SELFIE TO JOIN
                  </button>
                </div>
              )}
              
              {selfie && (
                <div style={{ textAlign: 'center', width: '100%', animation: 'cameraShutter 0.3s ease-out' }}>
                  <div style={{
                    position: 'relative',
                    width: '250px',
                    height: '250px',
                    margin: '0 auto',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    marginBottom: '1rem',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                    border: '3px solid rgba(255,255,255,0.3)'
                  }}>
                    <img 
                      src={selfie} 
                      alt="Your selfie" 
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block'
                      }} 
                    />
                    <div style={{
                      position: 'absolute',
                      bottom: '0.5rem',
                      left: 0,
                      right: 0,
                      textAlign: 'center'
                    }}>
                      <div style={{
                         display: 'inline-block',
                        backgroundColor: 'rgba(0,0,0,0.6)',
                        backdropFilter: 'blur(10px)',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '2rem',
                        color: 'white',
                        fontSize: '0.7rem',
                        // display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}>
                        <FaCheckCircle /> Selfie captured!
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button
                      onClick={retakeSelfie}
                      style={{
                        flex: 1,
                        backgroundColor: 'rgba(107, 114, 128, 0.8)',
                        color: 'white',
                        padding: '0.75rem',
                        borderRadius: '2rem',
                        fontWeight: '600',
                        border: 'none',
                        cursor: 'pointer',
                        transition: 'all 0.3s',
                        backdropFilter: 'blur(5px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(75, 85, 99, 0.9)';
                        e.currentTarget.style.transform = 'translateY(-2px)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(107, 114, 128, 0.8)';
                        e.currentTarget.style.transform = 'translateY(0)';
                      }}
                    >
                      <FaRedoAlt /> Retake
                    </button>
                    <button
                      onClick={continueToLocation}
                      style={{
                        flex: 1,
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: 'white',
                        padding: '0.75rem',
                        borderRadius: '2rem',
                        fontWeight: '600',
                        border: 'none',
                        cursor: 'pointer',
                        transition: 'all 0.3s',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.4)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <FaCheckCircle /> Continue
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Rejoin Section */}
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button
                onClick={() => navigate('/selfie?continue=true')}
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  color: 'white',
                  padding: '0.6rem',
                  borderRadius: '2rem',
                  fontWeight: '500',
                  fontSize: '0.8rem',
                  border: '1px solid rgba(255,255,255,0.3)',
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                  width: '100%',
                  backdropFilter: 'blur(5px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.2)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <FaSyncAlt /> rejoin if you were already in
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div style={{
                marginTop: '1rem',
                backgroundColor: 'rgba(254, 226, 226, 0.9)',
                border: '1px solid #ef4444',
                color: '#dc2626',
                padding: '0.6rem',
                borderRadius: '1rem',
                fontSize: '0.75rem',
                textAlign: 'center'
              }}>
                {error}
              </div>
            )}

            <canvas ref={canvasRef} style={{ display: 'none' }} />
          </div>
        </div>
      </div>
    </>
  );
};