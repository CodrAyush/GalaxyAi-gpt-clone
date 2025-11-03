'use client';

import { Bot } from 'lucide-react';

interface MessageSkeletonProps {
  count?: number;
}

export function MessageSkeleton({ count = 3 }: MessageSkeletonProps) {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex w-full items-start gap-4 px-4 py-4 bg-[#1f1f1f] animate-fade-in"
          style={{ animationDelay: `${idx * 100}ms` }}
          role="status"
          aria-label="Loading message"
        >
          {/* Avatar skeleton */}
          <div className="h-8 w-8 shrink-0 rounded-sm bg-white/10 flex items-center justify-center">
            <Bot className="h-4 w-4 text-white/20" />
          </div>

          {/* Content skeleton */}
          <div className="flex-1 space-y-3">
            {/* Text lines skeleton with shimmer */}
            <div className="space-y-2">
              <div className="h-4 bg-white/10 rounded w-full animate-shimmer" />
              <div className="h-4 bg-white/10 rounded w-4/5 animate-shimmer" style={{ animationDelay: '100ms' }} />
              <div className="h-4 bg-white/10 rounded w-3/5 animate-shimmer" style={{ animationDelay: '200ms' }} />
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

