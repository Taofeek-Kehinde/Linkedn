import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { FaArrowLeft, FaPaperPlane, FaUser, FaCircle } from 'react-icons/fa';
import io, { Socket } from 'socket.io-client';

interface Message {
  id: string;
  fromUserId: string;
  toUserId: string;
  fromUserName: string;
  toUserName: string;
  content: string;
  timestamp: Date;
  read: boolean;
}

export const ChatPage: React.FC = () => {
  const [selectedChatUser, setSelectedChatUser] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { currentShow, currentUser, attendees } = useApp();

  // Initialize Socket.IO connection
  useEffect(() => {
    if (!currentUser) return;

    const newSocket = io('http://localhost:5000', {
      transports: ['websocket'],
      query: { userId: currentUser.id }
    });

    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Socket connected');
      newSocket.emit('user-online', { userId: currentUser.id, userName: currentUser.name });
    });

    newSocket.on('private-message', (message: Message) => {
      setMessages(prev => [...prev, message]);
    });

    newSocket.on('user-online-status', ({ userId, isOnline }) => {
      if (isOnline) {
        setOnlineUsers(prev => [...prev, userId]);
      } else {
        setOnlineUsers(prev => prev.filter(id => id !== userId));
      }
    });

    return () => {
      newSocket.disconnect();
    };
  }, [currentUser]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMessages = async () => {
    if (!currentUser || !selectedChatUser) return;
    
    try {
      const response = await fetch(`http://localhost:5000/api/messages/${currentUser.id}/${selectedChatUser.userId}`);
      const data = await response.json();
      setMessages(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  // Fetch messages when user is selected
  useEffect(() => {
    if (selectedChatUser && currentUser) {
      fetchMessages();
      const interval = setInterval(fetchMessages, 3000);
      return () => clearInterval(interval);
    }
  }, [selectedChatUser, currentUser]);

  const handleSendMessage = async () => {
    if (!message.trim() || !currentUser || !selectedChatUser) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      fromUserId: currentUser.id,
      toUserId: selectedChatUser.userId,
      fromUserName: currentUser.name || 'User',
      toUserName: selectedChatUser.name || 'User',
      content: message,
      timestamp: new Date(),
      read: false
    };

    // Send via Socket.IO for real-time
    if (socket) {
      socket.emit('private-message', newMessage);
    }

    // Save to database
    try {
      await fetch('http://localhost:5000/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMessage)
      });
      setMessages([...messages, newMessage]);
      setMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const otherAttendees = attendees.filter(a => a.userId !== currentUser?.id);

  // Chat List View
  if (!selectedChatUser) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: '#1a1a2e',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '20px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px'
        }}>
          <button
            onClick={() => navigate('/show')}
            style={{
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              color: 'white',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <FaArrowLeft size={20} />
          </button>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 'bold', color: 'white' }}>Messages</h1>
            <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.8)' }}>{currentShow?.name}</p>
          </div>
        </div>

        {/* Chat List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
          {otherAttendees.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#6b7280' }}>
              <FaUser size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
              <p>No other attendees yet</p>
              <p style={{ fontSize: '12px', marginTop: '8px' }}>When others join, you can chat with them here</p>
            </div>
          ) : (
            otherAttendees.map((attendee) => (
              <button
                key={attendee.id}
                onClick={() => setSelectedChatUser(attendee)}
                style={{
                  width: '100%',
                  padding: '16px',
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  marginBottom: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  border: 'none'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.15)'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)'}
              >
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  backgroundColor: '#8b5cf6',
                  position: 'relative'
                }}>
                  {attendee.selfie ? (
                    <img
                      src={`http://localhost:5000${attendee.selfie}`}
                      alt={attendee.name || 'User'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontSize: '24px',
                      fontWeight: 'bold'
                    }}>
                      {(attendee.name || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                  {onlineUsers.includes(attendee.userId) && (
                    <FaCircle size={14} style={{ position: 'absolute', bottom: 2, right: 2, color: '#10b981' }} />
                  )}
                </div>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <h3 style={{ fontWeight: '600', color: 'white', marginBottom: '4px' }}>{attendee.name || `User_${attendee.userId.slice(-4)}`}</h3>
                  <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)' }}>{attendee.location}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // Chat View
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: '#1a1a2e',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '16px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
      }}>
        <button
          onClick={() => setSelectedChatUser(null)}
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: 'none',
            color: 'white',
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <FaArrowLeft size={18} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            overflow: 'hidden',
            backgroundColor: '#8b5cf6',
            position: 'relative'
          }}>
            {selectedChatUser.selfie ? (
              <img
                src={`http://localhost:5000${selectedChatUser.selfie}`}
                alt={selectedChatUser.name || 'User'}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '20px',
                fontWeight: 'bold'
              }}>
                {(selectedChatUser.name || 'U').charAt(0).toUpperCase()}
              </div>
            )}
            {onlineUsers.includes(selectedChatUser.userId) && (
              <FaCircle size={12} style={{ position: 'absolute', bottom: 2, right: 2, color: '#10b981' }} />
            )}
          </div>
          <div>
            <h2 style={{ fontWeight: 'bold', color: 'white' }}>{selectedChatUser.name || `User_${selectedChatUser.userId.slice(-4)}`}</h2>
            <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)' }}>{selectedChatUser.location}</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'rgba(255,255,255,0.5)' }}>
            <p>No messages yet</p>
            <p style={{ fontSize: '12px', marginTop: '8px' }}>Send a message to start chatting!</p>
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              display: 'flex',
              justifyContent: msg.fromUserId === currentUser?.id ? 'flex-end' : 'flex-start'
            }}
          >
            <div style={{
              maxWidth: '70%',
              padding: '12px 16px',
              borderRadius: '18px',
              backgroundColor: msg.fromUserId === currentUser?.id ? '#8b5cf6' : 'rgba(255,255,255,0.1)',
              color: msg.fromUserId === currentUser?.id ? 'white' : 'rgba(255,255,255,0.9)'
            }}>
              <p style={{ wordBreak: 'break-word', fontSize: '14px' }}>{msg.content}</p>
              <p style={{
                fontSize: '10px',
                marginTop: '4px',
                color: msg.fromUserId === currentUser?.id ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.5)',
                textAlign: 'right'
              }}>
                {formatTime(msg.timestamp)}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div style={{
        padding: '16px',
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderTop: '1px solid rgba(255,255,255,0.1)'
      }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Type a message..."
            style={{
              flex: 1,
              padding: '12px 16px',
              backgroundColor: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '24px',
              fontSize: '14px',
              color: 'white',
              outline: 'none'
            }}
            onFocus={(e) => e.target.style.borderColor = '#8b5cf6'}
            onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.2)'}
          />
          <button
            onClick={handleSendMessage}
            disabled={!message.trim()}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              border: 'none',
              color: 'white',
              cursor: message.trim() ? 'pointer' : 'not-allowed',
              opacity: message.trim() ? 1 : 0.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <FaPaperPlane size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};