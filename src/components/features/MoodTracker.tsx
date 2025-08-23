import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Smile, Meh, Frown, Heart, Zap } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card, CardContent, CardTitle } from '../ui/Card';
import type { MoodLabel } from '../../types';

const moodOptions: { label: MoodLabel; icon: React.ReactNode; color: string; emoji: string }[] = [
  { label: 'excellent', icon: <Heart size={20} />, color: 'text-green-400', emoji: '😊' },
  { label: 'good', icon: <Smile size={20} />, color: 'text-blue-400', emoji: '🙂' },
  { label: 'neutral', icon: <Meh size={20} />, color: 'text-yellow-400', emoji: '😐' },
  { label: 'bad', icon: <Frown size={20} />, color: 'text-orange-400', emoji: '😔' },
  { label: 'terrible', icon: <Zap size={20} />, color: 'text-red-400', emoji: '😢' },
];

export function MoodTracker() {
  const [selectedMood, setSelectedMood] = useState<MoodLabel | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleMoodSelect = (mood: MoodLabel) => {
    setSelectedMood(mood);
    // Here you would typically call the API to save the mood
    console.log('Selected mood:', mood);
  };

  const getCurrentMood = () => {
    // This would come from the API/context
    return 'neutral' as MoodLabel;
  };

  const currentMood = getCurrentMood();

  return (
    <Card className="w-full" hover={false}>
      <CardContent>
        <CardTitle className="text-sm text-dark-300 mb-3">How are you feeling?</CardTitle>
        
        {!isExpanded ? (
          <div className="space-y-3">
            {/* Current Mood Display */}
            <div className="flex items-center justify-between p-3 bg-dark-700/50 rounded-xl">
              <div className="flex items-center gap-3">
                <span className="text-2xl">
                  {moodOptions.find(m => m.label === currentMood)?.emoji}
                </span>
                <div>
                  <p className="text-white font-medium capitalize">{currentMood}</p>
                  <p className="text-xs text-dark-400">Last updated: 2 hours ago</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExpanded(true)}
              >
                Update
              </Button>
            </div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3"
          >
            {/* Mood Selection */}
            <div className="grid grid-cols-5 gap-2">
              {moodOptions.map((mood) => (
                <motion.button
                  key={mood.label}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleMoodSelect(mood.label)}
                  className={`p-3 rounded-xl border-2 transition-all duration-200 ${
                    selectedMood === mood.label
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
                </motion.button>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button
                variant="primary"
                size="sm"
                className="flex-1"
                onClick={() => {
                  if (selectedMood) {
                    // Save mood
                    setIsExpanded(false);
                  }
                }}
                disabled={!selectedMood}
              >
                Save Mood
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsExpanded(false)}
              >
                Cancel
              </Button>
            </div>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}
