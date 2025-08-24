import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Edit, Trash2, Calendar, Clock, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { TextArea } from '../components/ui/Input';
import { useApp } from '../contexts/AppContext';

interface JournalEntry {
  id: string;
  title: string;
  content: string;
  mood: string;
  tags: string[];
  timestamp: string;
  isPrivate: boolean;
}

export function JournalPage() {
  const { state } = useApp();
  const [entries, setEntries] = useState<JournalEntry[]>([
    {
      id: '1',
      title: 'Work Stress and Coping',
      content: 'Today was particularly challenging at work. The project deadline is approaching and I\'m feeling overwhelmed. I tried some deep breathing exercises during lunch which helped a bit. Need to remember to take breaks and not let work consume my entire day.',
      mood: 'stressed',
      tags: ['work', 'stress', 'coping'],
      timestamp: new Date().toISOString(),
      isPrivate: false,
    },
    {
      id: '2',
      title: 'Gratitude Practice',
      content: 'Today I\'m grateful for my supportive family, the beautiful weather, and the opportunity to work on meaningful projects. Even though work is stressful, I have a lot to be thankful for.',
      mood: 'grateful',
      tags: ['gratitude', 'family', 'positive'],
      timestamp: new Date(Date.now() - 86400000).toISOString(),
      isPrivate: false,
    },
  ]);
  
  const [showNewEntry, setShowNewEntry] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMood, setSelectedMood] = useState<string>('all');
  const [newEntry, setNewEntry] = useState({
    title: '',
    content: '',
    mood: 'neutral',
    tags: '',
    isPrivate: false,
  });

  const filteredEntries = entries.filter(entry => {
    const matchesSearch = entry.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         entry.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         entry.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesMood = selectedMood === 'all' || entry.mood === selectedMood;
    return matchesSearch && matchesMood;
  });

  const handleSaveEntry = () => {
    if (!newEntry.title.trim() || !newEntry.content.trim()) return;

    const entry: JournalEntry = {
      id: Date.now().toString(),
      title: newEntry.title,
      content: newEntry.content,
      mood: newEntry.mood,
      tags: newEntry.tags.split(',').map(tag => tag.trim()).filter(Boolean),
      timestamp: new Date().toISOString(),
      isPrivate: newEntry.isPrivate,
    };

    setEntries([entry, ...entries]);
    setNewEntry({ title: '', content: '', mood: 'neutral', tags: '', isPrivate: false });
    setShowNewEntry(false);
  };

  const handleDeleteEntry = (id: string) => {
    setEntries(entries.filter(entry => entry.id !== id));
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getMoodColor = (mood: string) => {
    const colors = {
      happy: 'text-green-400',
      grateful: 'text-blue-400',
      neutral: 'text-yellow-400',
      stressed: 'text-orange-400',
      sad: 'text-red-400',
    };
    return colors[mood as keyof typeof colors] || 'text-gray-400';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Journal</h1>
          <p className="text-dark-300 mt-1">Reflect on your thoughts and experiences</p>
        </div>
        <Button 
          variant="primary" 
          icon={<Plus size={16} />}
          onClick={() => setShowNewEntry(true)}
        >
          New Entry
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search entries..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                icon={<Search size={16} />}
              />
            </div>
            
            <select
              value={selectedMood}
              onChange={(e) => setSelectedMood(e.target.value)}
              className="input-field min-w-[200px]"
            >
              <option value="all">All Moods</option>
              <option value="happy">Happy</option>
              <option value="grateful">Grateful</option>
              <option value="neutral">Neutral</option>
              <option value="stressed">Stressed</option>
              <option value="sad">Sad</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* New Entry Form */}
      {showNewEntry && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>New Journal Entry</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Title"
                placeholder="What's on your mind?"
                value={newEntry.title}
                onChange={(e) => setNewEntry({ ...newEntry, title: e.target.value })}
              />
              
              <TextArea
                label="Content"
                placeholder="Write your thoughts, feelings, and experiences..."
                value={newEntry.content}
                onChange={(e) => setNewEntry({ ...newEntry, content: e.target.value })}
                rows={6}
              />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white mb-2">Mood</label>
                  <select
                    value={newEntry.mood}
                    onChange={(e) => setNewEntry({ ...newEntry, mood: e.target.value })}
                    className="input-field w-full"
                  >
                    <option value="happy">Happy</option>
                    <option value="grateful">Grateful</option>
                    <option value="neutral">Neutral</option>
                    <option value="stressed">Stressed</option>
                    <option value="sad">Sad</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-white mb-2">Tags (comma-separated)</label>
                  <Input
                    placeholder="work, stress, gratitude..."
                    value={newEntry.tags}
                    onChange={(e) => setNewEntry({ ...newEntry, tags: e.target.value })}
                  />
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="private"
                  checked={newEntry.isPrivate}
                  onChange={(e) => setNewEntry({ ...newEntry, isPrivate: e.target.checked })}
                  className="rounded border-dark-600 bg-dark-700 text-primary-500 focus:ring-primary-500"
                />
                <label htmlFor="private" className="text-sm text-white">
                  Private entry (only visible to you)
                </label>
              </div>
              
              <div className="flex gap-2">
                <Button variant="primary" onClick={handleSaveEntry}>
                  Save Entry
                </Button>
                <Button variant="outline" onClick={() => setShowNewEntry(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Entries List */}
      <div className="space-y-4">
        {filteredEntries.map((entry, index) => (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-xl mb-2">{entry.title}</CardTitle>
                    <div className="flex items-center gap-4 text-sm text-dark-400">
                      <div className="flex items-center gap-1">
                        <Calendar size={14} />
                        {formatDate(entry.timestamp)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock size={14} />
                        {formatTime(entry.timestamp)}
                      </div>
                      <span className={`capitalize ${getMoodColor(entry.mood)}`}>
                        {entry.mood}
                      </span>
                      {entry.isPrivate && (
                        <span className="text-secondary-400">Private</span>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteEntry(entry.id)}
                    icon={<Trash2 size={16} />}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-white mb-4 leading-relaxed">{entry.content}</p>
                
                {entry.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {entry.tags.map((tag, i) => (
                      <span
                        key={i}
                        className="px-2 py-1 bg-primary-500/20 border border-primary-500/30 rounded-full text-xs text-primary-400"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Empty State */}
      {filteredEntries.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 bg-dark-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <Edit size={24} className="text-dark-400" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No journal entries found</h3>
            <p className="text-dark-300 mb-4">
              {searchTerm || selectedMood !== 'all' 
                ? 'Try adjusting your search criteria or filters.'
                : 'Start your journaling journey by creating your first entry.'
              }
            </p>
            {!searchTerm && selectedMood === 'all' && (
              <Button variant="primary" onClick={() => setShowNewEntry(true)}>
                Write Your First Entry
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
