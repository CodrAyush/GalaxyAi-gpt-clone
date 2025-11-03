'use client';

import { Message, FileAttachment } from '@/types';
import { User, Bot, Edit2, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface ChatMessageProps {
  message: Message;
  onEdit?: (messageId: string, newContent: string) => void;
  isStreaming?: boolean;
}

export function ChatMessage({ message, onEdit, isStreaming = false }: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEdit = () => {
    setEditContent(message.content);
    setIsEditing(true);
  };

  const handleSave = () => {
    if (onEdit && (editContent !== message.content)) {
      onEdit(message._id || '', editContent);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditContent(message.content);
    setIsEditing(false);
  };

  return (
    <div
      className={cn(
        'group relative flex w-full items-start gap-4 px-4 py-4',
        isUser ? 'bg-[#171717]' : 'bg-[#1f1f1f]',
        'transition-colors'
      )}
      role="article"
      aria-label={isUser ? 'User message' : 'Assistant message'}
    >
      {/* Avatar */}
      <div
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-sm',
          isUser ? 'bg-green-600' : 'bg-purple-600'
        )}
        aria-hidden="true"
      >
        {isUser ? (
          <User className="h-4 w-4 text-white" />
        ) : (
          <Bot className="h-4 w-4 text-white" />
        )}
      </div>

      {/* Message Content */}
      <div className="flex-1 space-y-2 overflow-hidden">
        {/* Files */}
        {message.files && message.files.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {message.files.map((file) => (
              <div
                key={file.id}
                className="relative rounded-lg overflow-hidden border border-white/10"
              >
                {file.type === 'image' ? (
                  <Image
                    src={file.url}
                    alt={file.name}
                    width={200}
                    height={200}
                    className="object-cover"
                  />
                ) : (
                  <div className="p-3 bg-white/5 flex items-center gap-2">
                    <span className="text-sm">{file.name}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Message Text */}
        {isEditing && isUser ? (
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className="w-full min-h-[100px] p-3 bg-white/5 border border-white/10 rounded-lg text-white resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
            onKeyDown={(e) => {
              if ((e.key === 'Enter' && (e.metaKey || e.ctrlKey))) {
                e.preventDefault();
                handleSave();
              }
            }}
            autoFocus
          />
        ) : (
          <div className="prose prose-invert max-w-none">
            <p className="text-white text-[15px] leading-7 whitespace-pre-wrap break-words">
              {message.content}
              {isStreaming && (
                <span className="inline-block w-2 h-4 bg-white ml-1 animate-pulse" aria-label="Streaming" />
              )}
            </p>
          </div>
        )}

        {/* Message Actions */}
        {!isStreaming && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {isUser && onEdit && !isEditing && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-gray-400 hover:text-white"
                onClick={handleEdit}
                aria-label="Edit message"
              >
                <Edit2 className="h-3 w-3 mr-1" />
                Edit
              </Button>
            )}
            {isUser && isEditing && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={handleSave}
                  aria-label="Save edit"
                >
                  Save
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-gray-400 hover:text-white"
                  onClick={handleCancel}
                  aria-label="Cancel edit"
                >
                  Cancel
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-gray-400 hover:text-white"
              onClick={handleCopy}
              aria-label={copied ? 'Copied' : 'Copy message'}
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 mr-1" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

