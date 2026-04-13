export interface User {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  avatar?: string;
  authProvider: 'google' | 'phone';
  created_at?: string;
}

export interface Show {
  id: string;
  name: string;
  hostId: string;
  scheduledTime: Date;
  expiryTime: Date;
  duration: number;
  isVirtual: boolean;
  location: string;
  qrCode: string;
  status: 'upcoming' | 'live' | 'ended';
}

export interface Attendee {
  id: string;
  userId: string;
  showId: string;
  selfie: string;
  location: string;
  joinedAt: Date;
  lastActiveAt: Date;
  name?: string;
  avatar?: string;
}

export interface Message {
  id: string;
  showId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  timestamp: Date;
}

export interface SessionData {
  sessionToken: string;
  showId: string;
  userId: string;
}