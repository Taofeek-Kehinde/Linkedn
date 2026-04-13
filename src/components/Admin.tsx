import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface Show {
  id: string;
  name: string;
  location: string;
  scheduledTime: string;
  expiryTime: string;
  duration: number;
  isVirtual: boolean;
  status?: string;
}

export const AdminPanel: React.FC = () => {
  const [shows, setShows] = useState<Show[]>([]);
  const [showName, setShowName] = useState('');
  const [location, setLocation] = useState('');
  const [duration, setDuration] = useState(15);
  const [isVirtual, setIsVirtual] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedShow, setSelectedShow] = useState<Show | null>(null);
  const [showQRCode, setShowQRCode] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchShows();
  }, []);

  const fetchShows = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/shows');
      const data = await response.json();
      setShows(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch shows:', error);
    }
  };

  const handleCreateShow = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (!showName || !location || !scheduledDate || !scheduledTime) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }

    const scheduledDateTime = new Date(`${scheduledDate}T${scheduledTime}`);

    try {
      const response = await fetch('http://localhost:5000/api/shows', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: showName,
          hostId: 'admin_' + Date.now(),
          scheduledTime: scheduledDateTime.toISOString(),
          duration: duration,
          isVirtual: isVirtual,
          location: location,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create show');
      }

      const data = await response.json();
      setSuccess(`✅ Show created successfully! Show ID: ${data.showId}`);
      
      setShowName('');
      setLocation('');
      setDuration(15);
      setIsVirtual(false);
      setScheduledDate('');
      setScheduledTime('');
      
      await fetchShows();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError('Failed to create show. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteShow = async (showId: string, showName: string) => {
    if (window.confirm(`Are you sure you want to delete "${showName}"? This action cannot be undone.`)) {
      try {
        const response = await fetch(`http://localhost:5000/api/shows/${showId}`, {
          method: 'DELETE',
        });
        
        if (response.ok) {
          setSuccess(`✅ Show "${showName}" deleted successfully`);
          await fetchShows();
          setTimeout(() => setSuccess(''), 3000);
        } else {
          setError('Failed to delete show');
        }
      } catch (err) {
        setError('Failed to delete show');
      }
    }
  };

  const handleShowQR = (show: Show) => {
    setSelectedShow(show);
    setShowQRCode(true);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('✅ Copied to clipboard!');
  };

  const createLiveShowNow = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes() + 1).padStart(2, '0');
    
    setScheduledDate(`${year}-${month}-${day}`);
    setScheduledTime(`${hours}:${minutes}`);
    setShowName(`Live Show ${month}/${day}`);
    setLocation('Online Event');
    
    document.getElementById('create-show-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const getStatusBadge = (scheduledTime: string, expiryTime: string) => {
    const now = new Date();
    const scheduled = new Date(scheduledTime);
    const expiry = new Date(expiryTime);
    
    if (now > expiry) {
      return { text: 'Ended', color: '#ef4444', bg: '#fee2e2' };
    } else if (now >= scheduled && now <= expiry) {
      return { text: 'Live Now', color: '#10b981', bg: '#d1fae5' };
    } else {
      return { text: 'Upcoming', color: '#f59e0b', bg: '#fef3c7' };
    }
  };

  const animationStyles = `
    @keyframes gradientShift {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
    
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    
    .fade-in {
      animation: fadeIn 0.5s ease-out;
    }
  `;

  return (
    <>
      <style>{animationStyles}</style>
      <div style={{ 
        minHeight: '100vh', 
        width: '100%',
        background: 'linear-gradient(-45deg, #ee7752, #e73c7e, #23a6d5, #23d5ab)',
        backgroundSize: '400% 400%',
        animation: 'gradientShift 15s ease infinite',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflowY: 'auto'
      }}>
        {/* Header - Full Width */}
        <div style={{ 
          background: 'rgba(0, 0, 0, 0.3)', 
          backdropFilter: 'blur(10px)',
          color: 'white', 
          padding: 'clamp(1rem, 4vw, 1.5rem)', 
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)',
          borderBottom: '1px solid rgba(255,255,255,0.2)',
          width: '100%'
        }}>
          <div style={{ 
            maxWidth: '1400px', 
            margin: '0 auto', 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            flexWrap: 'wrap', 
            gap: '1rem',
            padding: '0 1rem'
          }}>
            <div>
              <h1 style={{ 
                fontSize: 'clamp(1.5rem, 5vw, 1.875rem)', 
                fontWeight: 'bold',
                textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
              }}>🎭 Admin Dashboard</h1>
              <p style={{ 
                opacity: 0.9, 
                marginTop: '0.25rem',
                textShadow: '1px 1px 2px rgba(0,0,0,0.2)'
              }}>Create and manage your shows</p>
            </div>
            <button
              onClick={() => navigate('/')}
              style={{
                backgroundColor: 'rgba(255,255,255,0.2)',
                color: 'white',
                padding: '0.5rem 1rem',
                borderRadius: '0.5rem',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.3s',
                backdropFilter: 'blur(5px)',
                fontWeight: '500',
                fontSize: 'clamp(0.75rem, 3vw, 0.875rem)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.3)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              ← Back to Join Page
            </button>
          </div>
        </div>

        {/* Main Content - Full Width with proper padding */}
        <div style={{ 
          maxWidth: '1400px', 
          margin: '0 auto', 
          padding: 'clamp(1rem, 4vw, 2rem)',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          {/* Quick Create Section */}
          <div style={{ 
            background: 'rgba(255,255,255,0.15)', 
            backdropFilter: 'blur(10px)',
            borderRadius: '1rem', 
            padding: 'clamp(1rem, 4vw, 1.5rem)', 
            marginBottom: '2rem',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            border: '1px solid rgba(255,255,255,0.2)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h3 style={{ 
                  fontSize: 'clamp(1rem, 4vw, 1.25rem)', 
                  fontWeight: 'bold', 
                  color: 'white',
                  textShadow: '1px 1px 2px rgba(0,0,0,0.2)'
                }}>
                  ⚡ Quick Create Live Show
                </h3>
                <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 'clamp(0.7rem, 3vw, 0.875rem)' }}>
                  Create a show that starts in 1 minute - perfect for immediate events
                </p>
              </div>
              <button
                onClick={createLiveShowNow}
                style={{
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  color: 'white',
                  padding: 'clamp(0.5rem, 3vw, 0.75rem) clamp(1rem, 4vw, 1.5rem)',
                  borderRadius: '0.5rem',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: 'clamp(0.75rem, 3vw, 1rem)',
                  transition: 'all 0.3s',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                  whiteSpace: 'nowrap'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)';
                }}
              >
                🎬 Create Live Show Now
              </button>
            </div>
          </div>

          {/* Create Show Form */}
          <div id="create-show-form" style={{ 
            background: 'rgba(255,255,255,0.95)', 
            borderRadius: '1rem', 
            padding: 'clamp(1rem, 4vw, 2rem)', 
            marginBottom: '2rem', 
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            backdropFilter: 'blur(10px)',
            width: '100%',
            boxSizing: 'border-box'
          }}>
            <h2 style={{ 
              fontSize: 'clamp(1.25rem, 5vw, 1.5rem)', 
              fontWeight: 'bold', 
              marginBottom: '1.5rem', 
              color: '#1f2937',
              textShadow: '1px 1px 2px rgba(0,0,0,0.05)'
            }}>Create New Show</h2>
            
            {error && (
              <div style={{ backgroundColor: '#fee2e2', border: '1px solid #ef4444', color: '#dc2626', padding: '0.75rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: 'clamp(0.75rem, 3vw, 0.875rem)' }}>
                 {error}
              </div>
            )}
            
            {success && (
              <div style={{ backgroundColor: '#d1fae5', border: '1px solid #10b981', color: '#065f46', padding: '0.75rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: 'clamp(0.75rem, 3vw, 0.875rem)' }}>
                {success}
              </div>
            )}

            <form onSubmit={handleCreateShow} style={{ width: '100%' }}>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
                gap: '1rem', 
                marginBottom: '1rem' 
              }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', color: '#374151', fontSize: 'clamp(0.75rem, 3vw, 0.875rem)' }}>Show Name *</label>
                  <input
                    type="text"
                    value={showName}
                    onChange={(e) => setShowName(e.target.value)}
                    required
                    placeholder="e.g., Candy & Classy Live"
                    style={{ 
                      width: '100%', 
                      padding: 'clamp(0.5rem, 2vw, 0.75rem)', 
                      border: '1px solid #d1d5db', 
                      borderRadius: '0.5rem',
                      fontSize: 'clamp(0.75rem, 3vw, 0.875rem)',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', color: '#374151', fontSize: 'clamp(0.75rem, 3vw, 0.875rem)' }}>Location *</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                    placeholder="e.g., New Orleans Hotel, Awka"
                    style={{ 
                      width: '100%', 
                      padding: 'clamp(0.5rem, 2vw, 0.75rem)', 
                      border: '1px solid #d1d5db', 
                      borderRadius: '0.5rem',
                      fontSize: 'clamp(0.75rem, 3vw, 0.875rem)',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', color: '#374151', fontSize: 'clamp(0.75rem, 3vw, 0.875rem)' }}>Duration (hours) *</label>
                  <input
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(parseInt(e.target.value))}
                    required
                    min="1"
                    max="48"
                    style={{ 
                      width: '100%', 
                      padding: 'clamp(0.5rem, 2vw, 0.75rem)', 
                      border: '1px solid #d1d5db', 
                      borderRadius: '0.5rem',
                      fontSize: 'clamp(0.75rem, 3vw, 0.875rem)',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', color: '#374151', fontSize: 'clamp(0.75rem, 3vw, 0.875rem)' }}>Date *</label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    required
                    style={{ 
                      width: '100%', 
                      padding: 'clamp(0.5rem, 2vw, 0.75rem)', 
                      border: '1px solid #d1d5db', 
                      borderRadius: '0.5rem',
                      fontSize: 'clamp(0.75rem, 3vw, 0.875rem)',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', color: '#374151', fontSize: 'clamp(0.75rem, 3vw, 0.875rem)' }}>Time *</label>
                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    required
                    style={{ 
                      width: '100%', 
                      padding: 'clamp(0.5rem, 2vw, 0.75rem)', 
                      border: '1px solid #d1d5db', 
                      borderRadius: '0.5rem',
                      fontSize: 'clamp(0.75rem, 3vw, 0.875rem)',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', color: '#374151', fontSize: 'clamp(0.75rem, 3vw, 0.875rem)' }}>Show Type</label>
                  <select
                    value={isVirtual ? 'virtual' : 'physical'}
                    onChange={(e) => setIsVirtual(e.target.value === 'virtual')}
                    style={{ 
                      width: '100%', 
                      padding: 'clamp(0.5rem, 2vw, 0.75rem)', 
                      border: '1px solid #d1d5db', 
                      borderRadius: '0.5rem',
                      fontSize: 'clamp(0.75rem, 3vw, 0.875rem)',
                      boxSizing: 'border-box'
                    }}
                  >
                    <option value="physical"> Physical Show</option>
                    <option value="virtual"> Virtual Show</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: 'clamp(0.6rem, 3vw, 0.75rem)',
                  borderRadius: '0.5rem',
                  fontWeight: '600',
                  fontSize: 'clamp(0.875rem, 3vw, 1rem)',
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.5 : 1,
                  transition: 'all 0.3s'
                }}
                onMouseEnter={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }
                }}
              >
                {loading ? 'Creating Show...' : '✨ Create Show'}
              </button>
            </form>
          </div>

          {/* Shows List */}
          <div style={{ 
            background: 'rgba(255,255,255,0.95)', 
            borderRadius: '1rem', 
            padding: 'clamp(1rem, 4vw, 2rem)', 
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            backdropFilter: 'blur(10px)',
            width: '100%',
            boxSizing: 'border-box',
            overflowX: 'auto'
          }}>
            <h2 style={{ 
              fontSize: 'clamp(1.25rem, 5vw, 1.5rem)', 
              fontWeight: 'bold', 
              marginBottom: '1.5rem', 
              color: '#1f2937',
              textShadow: '1px 1px 2px rgba(0,0,0,0.05)'
            }}>
              📺 Your Shows ({shows.length})
            </h2>
            
            {shows.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#6b7280', padding: '2rem' }}>No shows created yet. Create your first show above!</p>
            ) : (
              <div style={{ overflowX: 'auto', width: '100%' }}>
                <table style={{ 
                  width: '100%', 
                  borderCollapse: 'collapse',
                  minWidth: '600px'
                }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                      <th style={{ padding: '0.75rem', textAlign: 'left', fontSize: 'clamp(0.7rem, 2.5vw, 0.875rem)' }}>Show Name</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', fontSize: 'clamp(0.7rem, 2.5vw, 0.875rem)' }}>Location</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', fontSize: 'clamp(0.7rem, 2.5vw, 0.875rem)' }}>Show ID</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', fontSize: 'clamp(0.7rem, 2.5vw, 0.875rem)' }}>Status</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', fontSize: 'clamp(0.7rem, 2.5vw, 0.875rem)' }}>Starts</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', fontSize: 'clamp(0.7rem, 2.5vw, 0.875rem)' }}>Expires</th>
                      <th style={{ padding: '0.75rem', textAlign: 'left', fontSize: 'clamp(0.7rem, 2.5vw, 0.875rem)' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shows.map((show) => {
                      const status = getStatusBadge(show.scheduledTime, show.expiryTime);
                      return (
                        <tr key={show.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                          <td style={{ padding: '0.75rem', fontWeight: '500', fontSize: 'clamp(0.7rem, 2.5vw, 0.875rem)' }}>{show.name}</td>
                          <td style={{ padding: '0.75rem', fontSize: 'clamp(0.7rem, 2.5vw, 0.875rem)' }}>{show.location}</td>
                          <td style={{ padding: '0.75rem' }}>
                            <code style={{ backgroundColor: '#f3f4f6', padding: '0.25rem 0.5rem', borderRadius: '0.25rem', fontSize: 'clamp(0.65rem, 2.5vw, 0.875rem)' }}>
                              {show.id}
                            </code>
                          </td>
                          <td style={{ padding: '0.75rem' }}>
                            <span style={{
                              backgroundColor: status.bg,
                              color: status.color,
                              padding: '0.25rem 0.5rem',
                              borderRadius: '0.25rem',
                              fontSize: 'clamp(0.65rem, 2.5vw, 0.75rem)',
                              fontWeight: '600'
                            }}>
                              {status.text}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem', fontSize: 'clamp(0.65rem, 2.5vw, 0.875rem)' }}>{new Date(show.scheduledTime).toLocaleString()}</td>
                          <td style={{ padding: '0.75rem', fontSize: 'clamp(0.65rem, 2.5vw, 0.875rem)' }}>{new Date(show.expiryTime).toLocaleString()}</td>
                          <td style={{ padding: '0.75rem' }}>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                              
                              <button
                                onClick={() => copyToClipboard(show.id)}
                                style={{
                                  backgroundColor: '#3b82f6',
                                  color: 'white',
                                  padding: '0.25rem 0.75rem',
                                  borderRadius: '0.375rem',
                                  border: 'none',
                                  cursor: 'pointer',
                                  fontSize: 'clamp(0.65rem, 2.5vw, 0.875rem)',
                                  transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.backgroundColor = '#2563eb';
                                  e.currentTarget.style.transform = 'translateY(-1px)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.backgroundColor = '#3b82f6';
                                  e.currentTarget.style.transform = 'translateY(0)';
                                }}
                              >
                                 Copy Code
                              </button>
                              <button
                                onClick={() => handleDeleteShow(show.id, show.name)}
                                style={{
                                  backgroundColor: '#ef4444',
                                  color: 'white',
                                  padding: '0.25rem 0.75rem',
                                  borderRadius: '0.375rem',
                                  border: 'none',
                                  cursor: 'pointer',
                                  fontSize: 'clamp(0.65rem, 2.5vw, 0.875rem)',
                                  transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.backgroundColor = '#dc2626';
                                  e.currentTarget.style.transform = 'translateY(-1px)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.backgroundColor = '#ef4444';
                                  e.currentTarget.style.transform = 'translateY(0)';
                                }}
                              >
                                 Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* QR Code Modal */}
        {showQRCode && selectedShow && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            animation: 'fadeIn 0.2s ease-in-out',
            padding: '1rem'
          }}>
            <div style={{
              backgroundColor: 'white',
              borderRadius: '1.5rem',
              padding: 'clamp(1rem, 5vw, 2rem)',
              maxWidth: '450px',
              width: '90%',
              textAlign: 'center',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}>
              <h3 style={{ fontSize: 'clamp(1.25rem, 5vw, 1.5rem)', fontWeight: 'bold', marginBottom: '0.5rem', color: '#1f2937' }}>
                 Share This Show
              </h3>
              <p style={{ color: '#6b7280', marginBottom: '1.5rem', fontSize: 'clamp(0.75rem, 3vw, 0.875rem)' }}>
                Share with your audience - they can join using either method
              </p>
              
             

              <div style={{ marginBottom: '2rem' }}>
                <div style={{
                  borderTop: '1px solid #e5e7eb',
                  position: 'relative',
                  margin: '1rem 0'
                }}>
                  <span style={{
                    position: 'absolute',
                    top: '-0.75rem',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: 'white',
                    padding: '0 0.75rem',
                    color: '#9ca3af',
                    fontSize: 'clamp(0.7rem, 3vw, 0.875rem)'
                  }}>
                    OR
                  </span>
                </div>
              </div>

              <div style={{ marginBottom: '2rem' }}>
                <p style={{ marginBottom: '0.5rem', fontWeight: '500', color: '#374151', fontSize: 'clamp(0.75rem, 3vw, 0.875rem)' }}>
                   Enter Show Code Manually
                </p>
                <code style={{
                  display: 'inline-block',
                  backgroundColor: '#f3f4f6',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '0.75rem',
                  marginBottom: '0.5rem',
                  fontSize: 'clamp(0.875rem, 4vw, 1.25rem)',
                  fontWeight: 'bold',
                  fontFamily: 'monospace',
                  color: '#7c3aed',
                  wordBreak: 'break-all'
                }}>
                  {selectedShow.id}
                </code>
                <button
                  onClick={() => copyToClipboard(selectedShow.id)}
                  style={{
                    display: 'block',
                    width: '100%',
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    padding: '0.5rem',
                    borderRadius: '0.5rem',
                    border: 'none',
                    cursor: 'pointer',
                    marginTop: '0.5rem',
                    transition: 'all 0.2s',
                    fontSize: 'clamp(0.75rem, 3vw, 0.875rem)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#2563eb';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#3b82f6';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                   Copy Show Code
                </button>
              </div>

              
              
              
            </div>
          </div>
        )}
      </div>
    </>
  );
};