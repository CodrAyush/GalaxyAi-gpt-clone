'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FileAttachment } from '@/types';
import Image from 'next/image';

interface ChatInputProps {
  onSend: (message: string, files?: FileAttachment[]) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({ onSend, disabled = false, placeholder = 'Message ChatGPT...' }: ChatInputProps) {
  const [input, setInput] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<FileAttachment[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    if (input.trim() || attachedFiles.length > 0) {
      onSend(input.trim(), attachedFiles.length > 0 ? attachedFiles : undefined);
      setInput('');
      setAttachedFiles([]);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const fileAttachment: FileAttachment = {
          id: `${Date.now()}-${Math.random()}`,
          url: reader.result as string,
          type: file.type.startsWith('image/') ? 'image' : 'document',
          name: file.name,
          size: file.size,
          mimeType: file.type,
        };
        setAttachedFiles((prev) => [...prev, fileAttachment]);
      };
      if (file.type.startsWith('image/')) {
        reader.readAsDataURL(file);
      } else {
        reader.readAsDataURL(file);
      }
    });
  };

  const removeFile = (id: string) => {
    setAttachedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  return (
    <div className="bg-transparent">
      {/* Attached Files Preview */}
      {attachedFiles.length > 0 && (
        <div className="flex gap-2 p-3 border-b border-white/10 overflow-x-auto">
          {attachedFiles.map((file) => (
            <div
              key={file.id}
              className="relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border border-white/10"
            >
              {file.type === 'image' ? (
                <Image
                  src={file.url}
                  alt={file.name}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full bg-white/5 flex items-center justify-center">
                  <span className="text-xs text-center p-1">{file.name}</span>
                </div>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-0 right-0 h-5 w-5 bg-black/50 hover:bg-black/70"
                onClick={() => removeFile(file.id)}
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Input Area */}
      <div className="flex items-end gap-2 p-4">
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            rows={1}
            className="w-full resize-none bg-transparent text-white placeholder:text-gray-500 focus:outline-none text-[15px] leading-6 max-h-[200px] overflow-y-auto"
            style={{ minHeight: '24px', height: 'auto' }}
            aria-label="Message input"
            aria-multiline="true"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            multiple
            accept="image/*,.pdf,.doc,.docx,.txt"
            onChange={handleFileSelect}
          />
          <Button
            type="button"
            variant="ghost"
            className="h-9 px-2 md:px-3 text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-md flex items-center gap-2"
            disabled={disabled}
            aria-label="Add photos and files"
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip className="h-4 w-4" />
            <span className="hidden md:inline text-sm">Add photos & files</span>
          </Button>

          <Button
            onClick={handleSend}
            disabled={disabled || (!input.trim() && attachedFiles.length === 0)}
            size="icon"
            className="h-8 w-8 bg-white text-black hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

