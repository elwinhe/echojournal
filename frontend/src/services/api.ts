import axios from 'axios';
import type { 
  ChatMessage, 
  MoodEntry, 
  AttributeProfile, 
  TherapistMatch, 
  ChatInsights,
  UserProfile,
  ApiResponse 
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for adding auth tokens
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);

// Health check
export const healthCheck = async (): Promise<boolean> => {
  try {
    await api.get('/healthz');
    return true;
  } catch {
    return false;
  }
};

// Chat endpoints
export const sendMessage = async (
  sessionId: string, 
  text: string
): Promise<ApiResponse<{ reply: string; messages: ChatMessage[] }>> => {
  const response = await api.post('/chat', { sessionId, text });
  return response.data;
};

// Profile extraction
export const extractProfile = async (
  sessionId: string
): Promise<ApiResponse<AttributeProfile>> => {
  const response = await api.post('/extract', { sessionId });
  return response.data;
};

// Therapist matching
export const matchTherapists = async (
  sessionId: string,
  profile?: AttributeProfile
): Promise<ApiResponse<{ matches: TherapistMatch[]; usedProfile: AttributeProfile }>> => {
  const response = await api.post('/match', { sessionId, profile });
  return response.data;
};

// Insights
export const getInsights = async (
  sessionId: string,
  refresh?: boolean
): Promise<ApiResponse<{ insights: ChatInsights; usedProfile: AttributeProfile; freshProfile?: AttributeProfile }>> => {
  const response = await api.get('/insights', { 
    params: { sessionId, refresh } 
  });
  return response.data;
};

// Check-ins
export const createCheckIn = async (
  sessionId: string,
  label: MoodEntry['label'],
  note?: string,
  date?: string
): Promise<ApiResponse<{ saved: MoodEntry; recent: MoodEntry[]; streak: number }>> => {
  const response = await api.post('/checkin', { sessionId, label, note, date });
  return response.data;
};

export const getCheckIns = async (
  sessionId: string,
  start?: string,
  end?: string,
  limit?: number
): Promise<ApiResponse<{ items: MoodEntry[]; count: number; streak: number }>> => {
  const response = await api.get('/checkin', {
    params: { sessionId, start, end, limit }
  });
  return response.data;
};

export const deleteCheckIn = async (
  sessionId: string,
  date: string
): Promise<ApiResponse<{ deleted: boolean; recent: MoodEntry[]; streak: number }>> => {
  const response = await api.delete('/checkin', { 
    data: { sessionId, date } 
  });
  return response.data;
};

// User profile
export const getUserProfile = async (): Promise<ApiResponse<UserProfile>> => {
  const response = await api.get('/profile');
  return response.data;
};

export const updateUserProfile = async (
  profile: Partial<UserProfile>
): Promise<ApiResponse<UserProfile>> => {
  const response = await api.put('/profile', profile);
  return response.data;
};

// Mock data for development
export const mockData = {
  chatMessages: [
    {
      id: '1',
      sessionId: 'session-1',
      text: 'Hello! How are you feeling today?',
      isUser: false,
      timestamp: new Date().toISOString(),
      mode: 'check_in' as const,
    },
    {
      id: '2',
      sessionId: 'session-1',
      text: 'I\'ve been feeling a bit overwhelmed with work lately.',
      isUser: true,
      timestamp: new Date().toISOString(),
      mode: 'journaling' as const,
    },
  ],
  
  moodEntries: [
    {
      id: '1',
      sessionId: 'session-1',
      label: 'neutral' as const,
      note: 'Feeling okay, but a bit tired',
      date: new Date().toISOString().split('T')[0],
      timestamp: new Date().toISOString(),
    },
  ],
  
  therapistMatches: [
    {
      id: '1',
      name: 'Dr. Sarah Johnson',
      specialty: 'Anxiety & Stress Management',
      rating: 4.8,
      score: 0.92,
      why: 'Specializes in work-related stress and has excellent reviews for helping with overwhelm.',
      availability: ['Monday', 'Wednesday', 'Friday'],
      contact: {
        email: 'sarah.johnson@therapy.com',
        phone: '+1-555-0123',
      },
    },
    {
      id: '2',
      name: 'Dr. Michael Chen',
      specialty: 'Cognitive Behavioral Therapy',
      rating: 4.6,
      score: 0.87,
      why: 'Experienced in helping clients develop coping strategies for workplace stress.',
      availability: ['Tuesday', 'Thursday'],
      contact: {
        email: 'michael.chen@therapy.com',
      },
    },
  ],
  
  insights: {
    sessionId: 'session-1',
    moodTrend: ['neutral', 'good', 'bad', 'neutral'],
    keyThemes: ['work stress', 'overwhelm', 'time management'],
    stressLevel: 7,
    sleepQuality: 6,
    triggers: ['deadlines', 'meetings', 'email overload'],
    copingMechanisms: ['deep breathing', 'walking', 'music'],
    recommendations: [
      'Consider setting boundaries with work hours',
      'Try the 20-20-20 rule for screen breaks',
      'Schedule regular self-care activities'
    ],
    lastUpdated: new Date().toISOString(),
  },
  
  userProfile: {
    id: 'user-1',
    name: 'Alex Johnson',
    email: 'alex@example.com',
    preferences: {
      communicationStyle: 'direct and supportive',
      therapyGoals: ['reduce stress', 'improve work-life balance', 'develop coping skills'],
      preferredTherapistType: 'CBT specialist',
    },
    stats: {
      totalSessions: 12,
      currentStreak: 5,
      averageMood: 6.2,
      lastCheckIn: new Date().toISOString(),
    },
  },
};

export default api;
