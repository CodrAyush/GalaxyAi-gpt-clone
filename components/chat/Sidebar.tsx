'use client';

import { useEffect, useState } from 'react';
import { Plus, MessageSquare, Trash2, X, Search, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Conversation } from '@/types';
import { useUser, UserButton } from '@clerk/nextjs';

interface SidebarProps {
  conversations: Conversation[];
  selectedConversationId?: string;
  onNewConversation: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  isMobile?: boolean;
  onClose?: () => void;
  onRenameConversation?: (id: string, title: string) => void;
}

export function Sidebar({
  conversations,
  selectedConversationId,
  onNewConversation,
  onSelectConversation,
  onDeleteConversation,
  isMobile = false,
  onClose,
  onRenameConversation,
}: SidebarProps) {

  const { user } = useUser();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [width, setWidth] = useState<number>(288); // default 18rem (w-72)
  const [isResizing, setIsResizing] = useState(false);

  const [query, setQuery] = useState('')

  const filtered = conversations.filter((c) =>
    c.title.toLowerCase().includes(query.toLowerCase())
  )

  // Restore persisted width
  useEffect(() => {
    try {
      const saved = localStorage.getItem('sidebarWidthPx');
      if (saved) {
        const v = parseInt(saved, 10);
        if (!Number.isNaN(v)) setWidth(Math.min(420, Math.max(220, v)));
      }
    } catch {}
  }, []);

  // Resizing handlers
  useEffect(() => {
    if (!isResizing) return;
    const onMove = (e: MouseEvent) => {
      const newWidth = Math.min(420, Math.max(220, e.clientX));
      setWidth(newWidth);
    };
    const onUp = () => {
      setIsResizing(false);
      try { localStorage.setItem('sidebarWidthPx', String(width)); } catch {}
      document.body.style.cursor = '';
      document.body.classList.remove('select-none');
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    document.body.style.cursor = 'col-resize';
    document.body.classList.add('select-none');
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.classList.remove('select-none');
    };
  }, [isResizing, width]);

  const startResize = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsResizing(true);
  };

  return (
    <div
      className={cn(
        'relative z-50 flex flex-col h-full bg-[#0f0f0f] text-white border-r border-white/10',
        isMobile && 'fixed inset-y-0 left-0 z-50'
      )}
      role="complementary"
      aria-label="Conversation sidebar"
      style={{ width: `${width}px`, minWidth: `${width}px`, maxWidth: `${width}px` }}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-white/10">
        <Button
          onClick={onNewConversation}
          className="flex-1 bg-transparent hover:bg-white/10 text-white border border-white/20 h-9"
          aria-label="New conversation"
        >
          <Plus className="h-4 w-4 mr-2" />
          New chat
        </Button>
        {isMobile && onClose && (
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="ml-2 h-9 w-9 text-white hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats"
            className="w-full bg-white/5 border border-white/10 rounded-md pl-9 pr-3 py-2 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-white/20"
          />
        </div>
      </div>

      {/* Conversations List */}
      <ScrollArea className="flex-1">
        <div className="p-2 pr-3 space-y-1">
          {(query ? filtered : conversations).length === 0 ? (
            <div className="text-center text-gray-400 text-sm py-8">
              {query ? 'No results' : 'No conversations yet'}
            </div>
          ) : (
            (query ? filtered : conversations).map((conversation) => (
              <div
                key={conversation._id}
                className={cn(
                  'group relative flex items-center gap-2 rounded-lg pl-2 pr-2 py-2.5 text-sm cursor-pointer transition-colors',
                  selectedConversationId === conversation._id
                    ? 'bg-white/10'
                    : 'hover:bg-white/5'
                )}
                onMouseEnter={() => setHoveredId(conversation._id || null)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => {
                  if (editingId) return;
                  conversation._id && onSelectConversation(conversation._id)
                }}
                role="button"
                tabIndex={0}
                aria-label={`Conversation: ${conversation.title}`}
              >
                <MessageSquare className="h-4 w-4 flex-shrink-0" />
                {editingId === conversation._id ? (
                  <input
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    autoFocus
                    onBlur={() => {
                      if (!conversation._id) return;
                      const title = editingTitle.trim() || conversation.title;
                      setEditingId(null);
                      if (title !== conversation.title) {
                        onRenameConversation?.(conversation._id, title);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    className="flex-1 min-w-0 bg-transparent border border-white/20 rounded px-2 py-1 text-sm focus:outline-none"
                  />
                ) : (
                  <>
                    <span
                      className="flex-1 min-w-0 truncate"
                      onDoubleClick={() => {
                        setEditingId(conversation._id || null);
                        setEditingTitle(conversation.title);
                      }}
                    >
                      {conversation.title}
                    </span>
                    {/* Right-side actions - visible on hover */}
                    <div className="flex items-center gap-0.5 flex-shrink-0 ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-white/60 hover:text-white hover:bg-white/10"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(conversation._id || null);
                          setEditingTitle(conversation.title);
                        }}
                        aria-label={`Rename conversation: ${conversation.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-white/60 hover:text-red-400 hover:bg-white/10"
                        onClick={(e) => {
                          e.stopPropagation();
                          conversation._id && onDeleteConversation(conversation._id);
                        }}
                        aria-label={`Delete conversation: ${conversation.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center justify-between px-2 py-1.5 text-sm text-gray-400">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-white/10 flex items-center justify-center">
              {user?.firstName?.charAt(0) || 'U'}
            </div>
            <span className="truncate max-w-[120px]">{user?.fullName || 'User'}</span>
          </div>
          <div className="shrink-0">
            <UserButton afterSignOutUrl="/sign-in" />
          </div>
        </div>
      </div>

      {/* Resize handle */}
      <div
        onMouseDown={startResize}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize hover:bg-white/10 active:bg-white/20"
        style={{
          // Allow pointer events above main content edge
          zIndex: 60,
        }}
      />
    </div>
  );
}

