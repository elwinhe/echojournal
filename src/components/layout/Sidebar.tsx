import React from 'react';
import { motion } from 'framer-motion';
import { 
  MessageSquare, 
  BarChart3, 
  Users, 
  Lightbulb, 
  Calendar,
  Settings,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { MoodTracker } from '../features/MoodTracker';

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

const navigationItems = [
  { id: 'chat', label: 'Chat', icon: MessageSquare, path: '/' },
  { id: 'insights', label: 'Insights', icon: BarChart3, path: '/insights' },
  { id: 'therapists', label: 'Find Therapists', icon: Users, path: '/therapists' },
  { id: 'journal', label: 'Journal', icon: Lightbulb, path: '/journal' },
  { id: 'checkins', label: 'Check-ins', icon: Calendar, path: '/checkins' },
];

export function Sidebar({ isCollapsed, onToggle }: SidebarProps) {
  const { state, dispatch } = useApp();

  const toggleTheme = () => {
    const newTheme = state.theme === 'dark' ? 'light' : 'dark';
    dispatch({ type: 'SET_THEME', payload: newTheme });
  };

  return (
    <motion.div
      className="h-full glass-dark border-r border-white/10 flex flex-col"
      initial={{ width: isCollapsed ? 80 : 280 }}
      animate={{ width: isCollapsed ? 80 : 280 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
    >
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2"
            >
              <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">EJ</span>
              </div>
              <span className="font-semibold text-white">Echo Journal</span>
            </motion.div>
          )}
          <button
            onClick={onToggle}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navigationItems.map((item) => (
          <motion.div
            key={item.id}
            whileHover={{ x: 4 }}
            transition={{ duration: 0.2 }}
          >
            <a
              href={item.path}
              className={`sidebar-item ${item.id === 'chat' ? 'active' : ''}`}
            >
              <item.icon size={20} />
              {!isCollapsed && <span>{item.label}</span>}
            </a>
          </motion.div>
        ))}
      </nav>

      {/* Mood Tracker */}
      {!isCollapsed && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-4 border-t border-white/10"
        >
          <MoodTracker />
        </motion.div>
      )}

      {/* Footer */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              onClick={toggleTheme}
              className="sidebar-item"
            >
              {state.theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
              <span>Theme</span>
            </motion.button>
          )}
          {isCollapsed && (
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            >
              {state.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
