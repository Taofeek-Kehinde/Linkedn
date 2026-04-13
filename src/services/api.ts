import { User, Show, Attendee, Message } from '../types';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

class API {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('auth_token', token);
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('auth_token');
    }
    return this.token;
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    // Create headers with proper typing
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Add custom headers from options
    if (options.headers) {
      const customHeaders = options.headers as Record<string, string>;
      Object.keys(customHeaders).forEach(key => {
        headers[key] = customHeaders[key];
      });
    }

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: headers as HeadersInit,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || 'API request failed');
    }

    return response.json();
  }

  // Show endpoints
  async getShow(showId: string): Promise<Show> {
    const data = await this.request(`/shows/${showId}`);
    return {
      ...data,
      scheduledTime: new Date(data.scheduledTime),
      expiryTime: new Date(data.expiryTime),
    };
  }

  async getShowAttendees(showId: string): Promise<Attendee[]> {
    const data = await this.request(`/shows/${showId}/attendees`);
    return data.map((a: any) => ({
      ...a,
      joinedAt: new Date(a.joined_at),
      lastActiveAt: new Date(a.last_active_at),
    }));
  }

  async getShowMessages(showId: string): Promise<Message[]> {
    const messages = await this.request(`/shows/${showId}/messages`);
    return messages.map((msg: any) => ({
      ...msg,
      timestamp: new Date(msg.timestamp),
    }));
  }

  async getRemainingTime(showId: string): Promise<number> {
    const data = await this.request(`/shows/${showId}/remaining-time`);
    return data.remainingSeconds;
  }

  // Auth endpoints
  async authWithGoogle(email: string, name: string, avatar: string): Promise<{ user: User; token: string }> {
    const data = await this.request('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ email, name, avatar }),
    });
    this.setToken(data.token);
    return data;
  }

  async authWithPhone(phone: string, name?: string): Promise<{ user: User; token: string }> {
    const data = await this.request('/auth/phone', {
      method: 'POST',
      body: JSON.stringify({ phone, name }),
    });
    this.setToken(data.token);
    return data;
  }

  // Join show
  async joinShow(showId: string, userId: string, location: string, selfieFile: File): Promise<{ attendeeId: string; sessionToken: string }> {
    const formData = new FormData();
    formData.append('userId', userId);
    formData.append('location', location);
    formData.append('selfie', selfieFile);

    // Don't set Content-Type header for FormData (browser will set it with boundary)
    const token = this.getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}/shows/${showId}/join`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to join show' }));
      throw new Error(error.error || 'Failed to join show');
    }

    return response.json();
  }

  // Session check
  async checkPreviousSession(sessionToken: string, showId: string, userId: string): Promise<{ hasSession: boolean }> {
    return this.request(`/sessions/check?sessionToken=${sessionToken}&showId=${showId}&userId=${userId}`);
  }

  // Heartbeat
  async sendHeartbeat(attendeeId: string): Promise<void> {
    await this.request(`/attendees/${attendeeId}/heartbeat`, {
      method: 'POST',
    });
  }

  // Get user
  async getUser(userId: string): Promise<User> {
    return this.request(`/users/${userId}`);
  }
}

export const api = new API();