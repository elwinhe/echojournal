import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, TrendingUp, BarChart3, Plus, Edit, Trash2, Target } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { TextArea } from '../components/ui/Input';
import { useApp } from '../contexts/AppContext';
import type { MoodEntry, MoodLabel } from '../types';

export function CheckInsPage() {
  const { state } = useApp();
  const [checkIns, setCheckIns] = useState<MoodEntry[]>([
    {
      id: '1',
      sessionId: 'session-1',
      label: 'neutral',
      note: 'Feeling okay, but a bit tired from work',
      date: new Date().toISOString().split('T')[0],
      timestamp: new Date().toISOString(),
    },
    {
      id: '2',
      sessionId: 'session-1',
      label: 'good',
      note: 'Had a great workout this morning, feeling energized',
      date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
      timestamp: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: '3',
      sessionId: 'session-1',
      label: 'bad',
      note: 'Struggling with anxiety today, need to practice breathing exercises',
      date: new Date(Date.now() - 172800000).toISOString().split('T')[0],
      timestamp: new Date(Date.now() - 172800000).toISOString(),
    },
  ]);
  
  const [showNewCheckIn, setShowNewCheckIn] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [newCheckIn, setNewCheckIn] = useState({
    label: 'neutral' as MoodLabel,
    note: '',
  });

  const moodOptions: { label: MoodLabel; emoji: string; color: string; description: string }[] = [
    { label: 'excellent', emoji: '😊', color: 'text-green-400', description: 'Feeling amazing!' },
    { label: 'good', emoji: '🙂', color: 'text-blue-400', description: 'Feeling positive' },
    { label: 'neutral', emoji: '😐', color: 'text-yellow-400', description: 'Feeling okay' },
    { label: 'bad', emoji: '😔', color: 'text-orange-400', description: 'Feeling down' },
    { label: 'terrible', emoji: '😢', color: 'text-red-400', description: 'Feeling very low' },
  ];

  const handleSaveCheckIn = () => {
    const checkIn: MoodEntry = {
      id: Date.now().toString(),
      sessionId: state.currentSessionId,
      label: newCheckIn.label,
      note: newCheckIn.note,
      date: selectedDate,
      timestamp: new Date().toISOString(),
    };

    setCheckIns([checkIn, ...checkIns]);
    setNewCheckIn({ label: 'neutral', note: '' });
    setShowNewCheckIn(false);
  };

  const handleDeleteCheckIn = (id: string) => {
    setCheckIns(checkIns.filter(checkIn => checkIn.id !== id));
  };

  const getMoodStats = () => {
    const total = checkIns.length;
    const moodCounts = moodOptions.reduce((acc, mood) => {
      acc[mood.label] = checkIns.filter(c => c.label === mood.label).length;
      return acc;
    }, {} as Record<MoodLabel, number>);

    const averageMood = checkIns.reduce((sum, checkIn) => {
      const moodValues = { excellent: 5, good: 4, neutral: 3, bad: 2, terrible: 1 };
      return sum + moodValues[checkIn.label];
    }, 0) / total;

    return { total, moodCounts, averageMood };
  };

  const stats = getMoodStats();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStreak = () => {
    // Simple streak calculation - in real app would be more sophisticated
    return checkIns.length >= 3 ? 3 : checkIns.length;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Mood Check-ins</h1>
          <p className="text-dark-300 mt-1">Track your daily mood and emotional patterns</p>
        </div>
        <Button 
          variant="primary" 
          icon={<Plus size={16} />}
          onClick={() => setShowNewCheckIn(true)}
        >
          New Check-in
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-white mb-1">{stats.total}</div>
            <div className="text-sm text-dark-300">Total Check-ins</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-white mb-1">{getStreak()}</div>
            <div className="text-sm text-dark-300">Day Streak</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-white mb-1">{stats.averageMood.toFixed(1)}</div>
            <div className="text-sm text-dark-300">Avg Mood</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-white mb-1">
              {Math.round((stats.moodCounts.good + stats.moodCounts.excellent) / stats.total * 100)}%
            </div>
            <div className="text-sm text-dark-300">Positive Days</div>
          </CardContent>
        </Card>
      </div>

      {/* Mood Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="text-primary-500" size={20} />
            Mood Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {moodOptions.map((mood) => (
              <div key={mood.label} className="text-center">
                <div className="text-3xl mb-2">{mood.emoji}</div>
                <div className={`font-semibold capitalize ${mood.color}`}>
                  {mood.label}
                </div>
                <div className="text-2xl font-bold text-white">
                  {stats.moodCounts[mood.label]}
                </div>
                <div className="text-xs text-dark-400">
                  {stats.total > 0 ? Math.round((stats.moodCounts[mood.label] / stats.total) * 100) : 0}%
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* New Check-in Form */}
      {showNewCheckIn && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>New Mood Check-in</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white mb-2">Date</label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-white mb-3">How are you feeling?</label>
                <div className="grid grid-cols-5 gap-2">
                  {moodOptions.map((mood) => (
                    <button
                      key={mood.label}
                      onClick={() => setNewCheckIn({ ...newCheckIn, label: mood.label })}
                      className={`p-3 rounded-xl border-2 transition-all duration-200 ${
                        newCheckIn.label === mood.label
                          ? 'border-primary-500 bg-primary-500/20'
                          : 'border-dark-600 hover:border-dark-500 bg-dark-700/50'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-2xl">{mood.emoji}</span>
                        <span className={`text-xs font-medium capitalize ${mood.color}`}>
                          {mood.label}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              
              <TextArea
                label="Notes (optional)"
                placeholder="What's contributing to your mood today?"
                value={newCheckIn.note}
                onChange={(e) => setNewCheckIn({ ...newCheckIn, note: e.target.value })}
                rows={3}
              />
              
              <div className="flex gap-2">
                <Button variant="primary" onClick={handleSaveCheckIn}>
                  Save Check-in
                </Button>
                <Button variant="outline" onClick={() => setShowNewCheckIn(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Check-ins List */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Recent Check-ins</h2>
        
        {checkIns.map((checkIn, index) => (
          <motion.div
            key={checkIn.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="text-3xl">
                      {moodOptions.find(m => m.label === checkIn.label)?.emoji}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <span className={`font-semibold capitalize ${moodOptions.find(m => m.label === checkIn.label)?.color}`}>
                          {checkIn.label}
                        </span>
                        <span className="text-sm text-dark-400">
                          {formatDate(checkIn.date)}
                        </span>
                      </div>
                      {checkIn.note && (
                        <p className="text-white text-sm">{checkIn.note}</p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteCheckIn(checkIn.id)}
                    icon={<Trash2 size={16} />}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Empty State */}
      {checkIns.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 bg-dark-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <Target size={24} className="text-dark-400" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No check-ins yet</h3>
            <p className="text-dark-300 mb-4">
              Start tracking your mood to discover patterns and improve your mental health.
            </p>
            <Button variant="primary" onClick={() => setShowNewCheckIn(true)}>
              Start Your First Check-in
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
