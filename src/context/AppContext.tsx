import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Show, Attendee, Message } from '../types';
import { api } from '../services/api';
import io, { Socket } from 'socket.io-client';

interface AppContextType {
  currentUser: User | null;
  currentShow: Show | null;
  currentAttendee: Attendee | null;
  attendees: Attendee[];
  messages: Message[];
  showStatus: 'upcoming' | 'live' | 'ended';
  timeRemaining: number;
  socket: Socket | null;
  setCurrentUser: (user: User | null) => void;
  setCurrentShow: (show: Show | null) => void;
  setCurrentAttendee: (attendee: Attendee | null) => void;
  setAttendees: (attendees: Attendee[]) => void;
  addMessage: (message: Message) => void;
  sendMessage: (content: string) => void;
  loadShowData: (showId: string) => Promise<Show>;  // Changed from Promise<void> to Promise<Show>
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('currentUser');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });
  const [currentShow, setCurrentShow] = useState<Show | null>(() => {
    const saved = localStorage.getItem('currentShow');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });
  const [currentAttendee, setCurrentAttendee] = useState<Attendee | null>(() => {
    const saved = localStorage.getItem('currentAttendee');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [showStatus, setShowStatus] = useState<'upcoming' | 'live' | 'ended'>('upcoming');
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [socket, setSocket] = useState<Socket | null>(null);

  const loadShowData = async (showId: string): Promise<Show> => {
    try {
      console.log('Loading show data for:', showId);
      const show = await api.getShow(showId);
      setCurrentShow(show);
      setShowStatus(show.status);
      localStorage.setItem('currentShow', JSON.stringify(show));
      
      // Load attendees
      const attendeesData = await api.getShowAttendees(showId);
      setAttendees(attendeesData);
      console.log('Attendees loaded:', attendeesData.length);
      
      // Load messages
      const messagesData = await api.getShowMessages(showId);
      setMessages(messagesData);
      
      // Load remaining time
      const remainingTime = await api.getRemainingTime(showId);
      setTimeRemaining(remainingTime);
      
      console.log('Show fully loaded:', show);
      return show;
    } catch (error) {
      console.error('Failed to load show data:', error);
      throw error;
    }
  };

  const sendMessage = (content: string) => {
    if (!socket || !currentShow || !currentUser) return;
    
    socket.emit('send-message', {
      showId: currentShow.id,
      userId: currentUser.id,
      userName: currentUser.name,
      userAvatar: currentUser.avatar,
      content,
    });
  };

  const addMessage = (message: Message) => {
    setMessages(prev => [...prev, message]);
  };

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentShow) {
      localStorage.setItem('currentShow', JSON.stringify(currentShow));
    }
  }, [currentShow]);

  useEffect(() => {
    if (currentAttendee) {
      localStorage.setItem('currentAttendee', JSON.stringify(currentAttendee));
    }
  }, [currentAttendee]);

  // Poll attendees/time every 30s, heartbeat if attendee
  useEffect(() => {
    if (!currentShow || showStatus !== 'live') return;

    const interval = setInterval(async () => {
      try {
        const newAttendees = await api.getShowAttendees(currentShow.id);
        setAttendees(newAttendees);
        const newTime = await api.getRemainingTime(currentShow.id);
        setTimeRemaining(newTime);
        
        // Heartbeat if current attendee
        if (currentAttendee) {
          await api.sendHeartbeat(currentAttendee.id);
        }
      } catch (err) {
        console.error('Poll error:', err);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [currentShow?.id, showStatus, currentAttendee?.id]);

  return (
    <AppContext.Provider value={{
      currentUser,
      currentShow,
      currentAttendee,
      attendees,
      messages,
      showStatus,
      timeRemaining,
      socket,
      setCurrentUser,
      setCurrentShow,
      setCurrentAttendee,
      setAttendees,
      addMessage,
      sendMessage,
      loadShowData,
    }}>
      {children}
    </AppContext.Provider>
  );
};
