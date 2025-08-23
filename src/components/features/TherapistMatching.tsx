import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, Mail, Phone, Calendar, MapPin, Users, Filter } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useApp } from '../../contexts/AppContext';
import { mockData } from '../../services/api';
import type { TherapistMatch } from '../../types';

export function TherapistMatching() {
  const { state } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'score' | 'rating' | 'name'>('score');

  const therapists = mockData.therapistMatches;

  const specialties = ['all', ...Array.from(new Set(therapists.map(t => t.specialty)))];

  const filteredTherapists = therapists
    .filter(therapist => {
      const matchesSearch = therapist.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           therapist.specialty.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesSpecialty = selectedSpecialty === 'all' || therapist.specialty === selectedSpecialty;
      return matchesSearch && matchesSpecialty;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'score':
          return b.score - a.score;
        case 'rating':
          return b.rating - a.rating;
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

  const getScoreColor = (score: number) => {
    if (score >= 0.9) return 'text-green-400';
    if (score >= 0.8) return 'text-blue-400';
    if (score >= 0.7) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 0.9) return 'Excellent Match';
    if (score >= 0.8) return 'Great Match';
    if (score >= 0.7) return 'Good Match';
    return 'Fair Match';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Find Your Therapist</h1>
          <p className="text-dark-300 mt-1">AI-powered matching based on your profile and preferences</p>
        </div>
        <Button variant="primary" icon={<Users size={16} />}>
          View All Therapists
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search therapists or specialties..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                icon={<Filter size={16} />}
              />
            </div>
            
            <div className="flex gap-4">
              <select
                value={selectedSpecialty}
                onChange={(e) => setSelectedSpecialty(e.target.value)}
                className="input-field min-w-[200px]"
              >
                {specialties.map(specialty => (
                  <option key={specialty} value={specialty}>
                    {specialty === 'all' ? 'All Specialties' : specialty}
                  </option>
                ))}
              </select>
              
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'score' | 'rating' | 'name')}
                className="input-field min-w-[150px]"
              >
                <option value="score">Sort by Match</option>
                <option value="rating">Sort by Rating</option>
                <option value="name">Sort by Name</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredTherapists.map((therapist, index) => (
          <motion.div
            key={therapist.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-xl mb-2">{therapist.name}</CardTitle>
                    <p className="text-secondary-400 font-medium">{therapist.specialty}</p>
                  </div>
                  <div className="text-right">
                    <div className={`text-2xl font-bold ${getScoreColor(therapist.score)}`}>
                      {Math.round(therapist.score * 100)}%
                    </div>
                    <div className="text-xs text-dark-400">{getScoreLabel(therapist.score)}</div>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Rating */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={16}
                        className={i < Math.floor(therapist.rating) ? 'text-yellow-400 fill-current' : 'text-dark-400'}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-white">{therapist.rating}</span>
                  <span className="text-sm text-dark-400">({Math.floor(Math.random() * 100) + 50} reviews)</span>
                </div>

                {/* Why this match */}
                <div className="p-3 bg-primary-500/10 border border-primary-500/20 rounded-xl">
                  <p className="text-sm text-white">{therapist.why}</p>
                </div>

                {/* Availability */}
                <div>
                  <h4 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
                    <Calendar size={16} />
                    Availability
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {therapist.availability.map((day, i) => (
                      <span
                        key={i}
                        className="px-2 py-1 bg-dark-600 rounded-full text-xs text-white"
                      >
                        {day}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Contact Info */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-dark-300">
                    <Mail size={16} />
                    <span>{therapist.contact.email}</span>
                  </div>
                  {therapist.contact.phone && (
                    <div className="flex items-center gap-2 text-sm text-dark-300">
                      <Phone size={16} />
                      <span>{therapist.contact.phone}</span>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  <Button variant="primary" className="flex-1" icon={<Mail size={16} />}>
                    Contact
                  </Button>
                  <Button variant="outline" icon={<Calendar size={16} />}>
                    Schedule
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* No Results */}
      {filteredTherapists.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <Users size={48} className="mx-auto text-dark-400 mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No therapists found</h3>
            <p className="text-dark-300 mb-4">
              Try adjusting your search criteria or filters to find more matches.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm('');
                setSelectedSpecialty('all');
              }}
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Match Quality Info */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-white mb-4">How Matching Works</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-green-400 font-bold">90%+</span>
              </div>
              <h4 className="font-medium text-white">Excellent Match</h4>
              <p className="text-sm text-dark-300">Perfect alignment with your needs</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-blue-400 font-bold">80-89%</span>
              </div>
              <h4 className="font-medium text-white">Great Match</h4>
              <p className="text-sm text-dark-300">Strong compatibility and expertise</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-yellow-400 font-bold">70-79%</span>
              </div>
              <h4 className="font-medium text-white">Good Match</h4>
              <p className="text-sm text-dark-300">Suitable for your requirements</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
