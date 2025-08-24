import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import type { UserProfile, ChatMessage, MoodEntry, AttributeProfile } from '../types';
import { getUserProfile, mockData } from '../services/api';

interface AppState {
  userProfile: UserProfile | null;
  currentSessionId: string;
  messages: ChatMessage[];
  moodEntries: MoodEntry[];
  profile: AttributeProfile | null;
  isLoading: boolean;
  error: string | null;
  theme: 'dark' | 'light';
}

type AppAction =
  | { type: 'SET_USER_PROFILE'; payload: UserProfile }
  | { type: 'SET_CURRENT_SESSION'; payload: string }
  | { type: 'ADD_MESSAGE'; payload: ChatMessage }
  | { type: 'SET_MESSAGES'; payload: ChatMessage[] }
  | { type: 'ADD_MOOD_ENTRY'; payload: MoodEntry }
  | { type: 'SET_MOOD_ENTRIES'; payload: MoodEntry[] }
  | { type: 'SET_PROFILE'; payload: AttributeProfile }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_THEME'; payload: 'dark' | 'light' }
  | { type: 'RESET_STATE' };

const initialState: AppState = {
  userProfile: null,
  currentSessionId: 'session-1',
  messages: [],
  moodEntries: [],
  profile: null,
  isLoading: false,
  error: null,
  theme: 'dark',
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_USER_PROFILE':
      return { ...state, userProfile: action.payload };
    case 'SET_CURRENT_SESSION':
      return { ...state, currentSessionId: action.payload };
    case 'ADD_MESSAGE':
      return { ...state, messages: [...state.messages, action.payload] };
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    case 'ADD_MOOD_ENTRY':
      return { ...state, moodEntries: [...state.moodEntries, action.payload] };
    case 'SET_MOOD_ENTRIES':
      return { ...state, moodEntries: action.payload };
    case 'SET_PROFILE':
      return { ...state, profile: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'SET_THEME':
      return { ...state, theme: action.payload };
    case 'RESET_STATE':
      return initialState;
    default:
      return state;
  }
}

interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  loadUserProfile: () => Promise<void>;
  loadMockData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const loadUserProfile = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'SET_ERROR', payload: null });
      
      const response = await getUserProfile();
      if (response.success) {
        dispatch({ type: 'SET_USER_PROFILE', payload: response.data });
      } else {
        throw new Error(response.error || 'Failed to load user profile');
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load user profile' });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const loadMockData = () => {
    dispatch({ type: 'SET_MESSAGES', payload: mockData.chatMessages });
    dispatch({ type: 'SET_MOOD_ENTRIES', payload: mockData.moodEntries });
    dispatch({ type: 'SET_USER_PROFILE', payload: mockData.userProfile });
  };

  useEffect(() => {
    // Load theme from localStorage
    const savedTheme = localStorage.getItem('theme') as 'dark' | 'light';
    if (savedTheme) {
      dispatch({ type: 'SET_THEME', payload: savedTheme });
    }

    // Load mock data for development
    loadMockData();
  }, []);

  useEffect(() => {
    // Save theme to localStorage
    localStorage.setItem('theme', state.theme);
    
    // Apply theme to document
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }, [state.theme]);

  const value: AppContextType = {
    state,
    dispatch,
    loadUserProfile,
    loadMockData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
