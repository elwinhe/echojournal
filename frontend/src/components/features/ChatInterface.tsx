import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Mic, MicOff, Loader2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card, CardContent } from '../ui/Card';
import { useApp } from '../../contexts/AppContext';
import type { ChatMessage } from '../../types';

export function ChatInterface() {
  const { state, dispatch } = useApp();
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [state.messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      sessionId: state.currentSessionId,
      text: inputValue.trim(),
      isUser: true,
      timestamp: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_MESSAGE', payload: userMessage });
    setInputValue('');
    setIsLoading(true);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sessionId: state.currentSessionId,
        text: "I understand you're feeling overwhelmed with work. Let's talk about what's been causing this stress and explore some coping strategies together.",
        isUser: false,
        timestamp: new Date().toISOString(),
        mode: 'therapy_like',
      };

      dispatch({ type: 'ADD_MESSAGE', payload: aiMessage });
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const toggleRecording = () => {
    setIsRecording(!isRecording);
    // Here you would implement voice recording functionality
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <AnimatePresence>
          {state.messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[70%] ${message.isUser ? 'order-2' : 'order-1'}`}>
                <Card className={`${message.isUser ? 'bg-primary-500/20 border-primary-500/30' : 'bg-dark-700/50'}`}>
                  <CardContent className="p-4">
                    <p className="text-white mb-2">{message.text}</p>
                    <div className="flex items-center justify-between text-xs text-dark-400">
                      <span>{formatTime(message.timestamp)}</span>
                      {message.mode && (
                        <span className="px-2 py-1 bg-dark-600 rounded-full capitalize">
                          {message.mode.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center mx-2 ${
                message.isUser 
                  ? 'bg-gradient-to-r from-primary-500 to-secondary-500 order-1' 
                  : 'bg-gradient-to-r from-accent-500 to-primary-500 order-2'
              }`}>
                <span className="text-white text-sm font-medium">
                  {message.isUser ? 'U' : 'AI'}
                </span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Loading indicator */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-start"
          >
            <div className="order-2">
              <Card className="bg-dark-700/50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Loader2 className="animate-spin text-primary-500" size={16} />
                    <span className="text-dark-300">AI is thinking...</span>
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-accent-500 to-primary-500 flex items-center justify-center mx-2 order-1">
              <span className="text-white text-sm font-medium">AI</span>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-6 border-t border-white/10">
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <Input
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message or use voice..."
              className="min-h-[50px]"
            />
          </div>
          
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="md"
              onClick={toggleRecording}
              className={`${isRecording ? 'text-red-400 bg-red-500/20' : ''}`}
            >
              {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
            </Button>
            
            <Button
              variant="primary"
              size="md"
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
              icon={<Send size={16} />}
            >
              Send
            </Button>
          </div>
        </div>
        
        {/* Quick Actions */}
        <div className="flex gap-2 mt-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setInputValue("I'm feeling overwhelmed today...")}
          >
            Feeling overwhelmed
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setInputValue("I had a great day today!")}
          >
            Great day
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setInputValue("I need help with...")}
          >
            Need help
          </Button>
        </div>
      </div>
    </div>
  );
}
