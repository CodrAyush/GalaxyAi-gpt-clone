'use client';

import { Bot } from 'lucide-react';

export function TypingIndicator() {
  return (
    <div className="flex w-full items-start gap-4 px-4 py-4 bg-[#1f1f1f] animate-fade-in" role="status" aria-label="AI is typing">
      {/* Avatar */}
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-purple-600 animate-pulse">
        <Bot className="h-4 w-4 text-white" />
      </div>

      {/* Typing dots */}
      <div className="flex items-center gap-1.5 py-2">
        <span 
          className="h-2 w-2 rounded-full bg-purple-400 shadow-lg shadow-purple-500/50" 
          style={{ 
            animation: 'bounce 1.4s ease-in-out infinite',
            animationDelay: '0ms'
          }} 
        />
        <span 
          className="h-2 w-2 rounded-full bg-purple-400 shadow-lg shadow-purple-500/50" 
          style={{ 
            animation: 'bounce 1.4s ease-in-out infinite',
            animationDelay: '200ms'
          }} 
        />
        <span 
          className="h-2 w-2 rounded-full bg-purple-400 shadow-lg shadow-purple-500/50" 
          style={{ 
            animation: 'bounce 1.4s ease-in-out infinite',
            animationDelay: '400ms'
          }} 
        />
      </div>
    </div>
  );
}

