import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AppProvider } from './contexts/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { ChatInterface } from './components/features/ChatInterface';
import { InsightsDashboard } from './components/features/InsightsDashboard';
import { TherapistMatching } from './components/features/TherapistMatching';
import { JournalPage } from './pages/JournalPage';
import { CheckInsPage } from './pages/CheckInsPage';

function AppContent() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900">
      {/* Sidebar */}
      <Sidebar 
        isCollapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <AnimatePresence mode="wait">
          <Routes>
            <Route 
              path="/" 
              element={
                <motion.div
                  key="chat"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="flex-1 flex flex-col"
                >
                  <ChatInterface />
                </motion.div>
              } 
            />
            <Route 
              path="/insights" 
              element={
                <motion.div
                  key="insights"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="flex-1 overflow-y-auto p-6"
                >
                  <InsightsDashboard />
                </motion.div>
              } 
            />
            <Route 
              path="/therapists" 
              element={
                <motion.div
                  key="therapists"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="flex-1 overflow-y-auto p-6"
                >
                  <TherapistMatching />
                </motion.div>
              } 
            />
            <Route 
              path="/journal" 
              element={
                <motion.div
                  key="journal"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="flex-1 overflow-y-auto p-6"
                >
                  <JournalPage />
                </motion.div>
              } 
            />
            <Route 
              path="/checkins" 
              element={
                <motion.div
                  key="checkins"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="flex-1 overflow-y-auto p-6"
                >
                  <CheckInsPage />
                </motion.div>
              } 
            />
          </Routes>
        </AnimatePresence>
      </div>
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
