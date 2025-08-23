export interface ChatMessage {
  id: string;
  sessionId: string;
  text: string;
  isUser: boolean;
  timestamp: string;
  mode?: ChatMode;
}

export type ChatMode = 'journaling' | 'life_advice' | 'therapy_like' | 'smalltalk' | 'check_in';

export interface MoodEntry {
  id: string;
  sessionId: string;
  label: MoodLabel;
  note?: string;
  date: string;
  timestamp: string;
}

export type MoodLabel = 'excellent' | 'good' | 'neutral' | 'bad' | 'terrible';

export interface AttributeProfile {
  id: string;
  sessionId: string;
  attributes: {
    [key: string]: {
      value: string | number | boolean;
      confidence: number;
      source_span?: string;
    };
  };
  lastUpdated: string;
}

export interface TherapistMatch {
  id: string;
  name: string;
  specialty: string;
  rating: number;
  score: number;
  why: string;
  availability: string[];
  contact: {
    email: string;
    phone?: string;
  };
}

export interface ChatInsights {
  sessionId: string;
  moodTrend: MoodLabel[];
  keyThemes: string[];
  stressLevel: number;
  sleepQuality: number;
  triggers: string[];
  copingMechanisms: string[];
  recommendations: string[];
  lastUpdated: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  preferences: {
    communicationStyle: string;
    therapyGoals: string[];
    preferredTherapistType: string;
  };
  stats: {
    totalSessions: number;
    currentStreak: number;
    averageMood: number;
    lastCheckIn: string;
  };
}

export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  error?: string;
}
