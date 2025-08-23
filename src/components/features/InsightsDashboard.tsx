import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Activity, Target, Lightbulb, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { useApp } from '../../contexts/AppContext';
import { mockData } from '../../services/api';

export function InsightsDashboard() {
  const { state } = useApp();
  const insights = mockData.insights;

  const getMoodColor = (mood: string) => {
    const colors = {
      excellent: 'text-green-400',
      good: 'text-blue-400',
      neutral: 'text-yellow-400',
      bad: 'text-orange-400',
      terrible: 'text-red-400',
    };
    return colors[mood as keyof typeof colors] || 'text-gray-400';
  };

  const getMoodEmoji = (mood: string) => {
    const emojis = {
      excellent: '😊',
      good: '🙂',
      neutral: '😐',
      bad: '😔',
      terrible: '😢',
    };
    return emojis[mood as keyof typeof emojis] || '😐';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Your Insights</h1>
          <p className="text-dark-300 mt-1">Discover patterns in your mental health journey</p>
        </div>
        <Button variant="primary" icon={<Calendar size={16} />}>
          Export Report
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {/* Mood Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="text-primary-500" size={20} />
              Mood Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {insights.moodTrend.slice(-5).map((mood, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center justify-between p-3 bg-dark-700/30 rounded-xl"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{getMoodEmoji(mood)}</span>
                    <span className={`font-medium capitalize ${getMoodColor(mood)}`}>
                      {mood}
                    </span>
                  </div>
                  <span className="text-sm text-dark-400">
                    {index === 0 ? 'Today' : `${index} day${index > 1 ? 's' : ''} ago`}
                  </span>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Key Themes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="text-secondary-500" size={20} />
              Key Themes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {insights.keyThemes.map((theme, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center gap-3 p-3 bg-dark-700/30 rounded-xl"
                >
                  <div className="w-2 h-2 bg-secondary-500 rounded-full"></div>
                  <span className="text-white capitalize">{theme}</span>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Stress & Sleep */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="text-accent-500" size={20} />
              Stress & Sleep
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-dark-300">Stress Level</span>
                  <span className="text-sm font-medium text-white">{insights.stressLevel}/10</span>
                </div>
                <div className="w-full bg-dark-700 rounded-full h-2">
                  <motion.div
                    className="bg-gradient-to-r from-red-500 to-orange-500 h-2 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${(insights.stressLevel / 10) * 100}%` }}
                    transition={{ duration: 1, delay: 0.5 }}
                  />
                </div>
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-dark-300">Sleep Quality</span>
                  <span className="text-sm font-medium text-white">{insights.sleepQuality}/10</span>
                </div>
                <div className="w-full bg-dark-700 rounded-full h-2">
                  <motion.div
                    className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${(insights.sleepQuality / 10) * 100}%` }}
                    transition={{ duration: 1, delay: 0.7 }}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Triggers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingDown className="text-red-500" size={20} />
              Triggers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {insights.triggers.map((trigger, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center gap-2 p-2 bg-red-500/10 border border-red-500/20 rounded-lg"
                >
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  <span className="text-sm text-white">{trigger}</span>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Coping Mechanisms */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="text-green-500" size={20} />
              Coping Strategies
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {insights.copingMechanisms.map((mechanism, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center gap-2 p-2 bg-green-500/10 border border-green-500/20 rounded-lg"
                >
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm text-white capitalize">{mechanism}</span>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card className="lg:col-span-2 xl:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="text-yellow-500" size={20} />
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {insights.recommendations.map((recommendation, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl"
                >
                  <p className="text-sm text-white">{recommendation}</p>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
