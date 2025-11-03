'use client';

import { useState, useEffect, useRef } from 'react';
import { Message, Conversation, FileAttachment } from '@/types';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Menu, PanelLeftOpen, PanelLeftClose } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sidebar } from './Sidebar';
import { useChatStream } from '@/lib/hooks/useChatStream';
import { TypingIndicator } from './TypingIndicator';
import { MessageSkeleton } from './MessageSkeleton';

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const media = window.matchMedia(query);
    setMatches(media.matches);
    
    const listener = (e: MediaQueryListEvent) => setMatches(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [query]);

  return mounted ? matches : false;
}

interface ChatContainerProps {
  initialConversation?: Conversation;
  initialMessages?: Message[];
}

export function ChatContainer({ initialConversation, initialMessages = [] }: ChatContainerProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | undefined>(
    initialConversation?._id
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isWaitingForResponse, setIsWaitingForResponse] = useState(false);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const inputContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const { sendMessage, isStreaming: isApiStreaming, streamingContent } = useChatStream({
    onComplete: async (message) => {
      setMessages((prev) => [...prev, message]);
      setIsWaitingForResponse(false);
      
      // If we just created a new conversation, update sidebar
      // Check if message has a conversationId that's different from 'new'
      if (message.conversationId && 
          typeof message.conversationId === 'string' && 
          message.conversationId !== 'new' &&
          (message.conversationId !== selectedConversationId || !selectedConversationId || selectedConversationId === 'new')) {
        // Reload conversations list to include the newly created one
        try {
          const res = await fetch('/api/conversations');
          const data = await res.json();
          if (res.ok && data.conversations) {
            setConversations(data.conversations);
            // Set the newly created conversation as selected
            setSelectedConversationId(message.conversationId);
          }
        } catch (e) {
          console.error('Failed to reload conversations', e);
        }
      }
    },
    onError: (error) => {
      console.error('Chat error:', error);
      const msg = (error as any)?.message || 'Something went wrong.'
      const code = (error as any)?.code || (error as any)?.status
      if (code === 402 || /requires more credits/i.test(msg)) {
        setErrorBanner('Free limit reached for the current API key. Please try again later or reduce the response length.');
      } else {
        setErrorBanner('Request failed. Please try again.');
      }
      setTimeout(() => setErrorBanner(null), 8000)
    },
  });

  useEffect(() => {
    scrollToBottom();
  }, [messages, isApiStreaming, streamingContent]);

  useEffect(() => {
    if (!isDesktop && messages.length === 0 && inputContainerRef.current) {
      setTimeout(() => {
        const rect = inputContainerRef.current?.getBoundingClientRect();
        if (rect) {
          const scrollY = window.scrollY + rect.top - (window.innerHeight / 2) + (rect.height / 2);
          window.scrollTo({ top: Math.max(0, scrollY), behavior: 'smooth' });
        }
      }, 200);
    }
  }, [messages.length, isDesktop]);

  // Load conversations on mount
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/conversations')
        const data = await res.json()
        if (res.ok) setConversations(data.conversations)
      } catch (e) {
        console.error('Failed to load conversations', e)
      }
    })()
  }, [])

  const handleSend = async (content: string, files?: FileAttachment[]) => {
    if (!content.trim() && (!files || files.length === 0)) return;

    // Set loading state - waiting for response
    setIsWaitingForResponse(true);

    // If there are local dataURL files, upload to Cloudinary first
    let uploadedFiles: FileAttachment[] | undefined = undefined
    if (files && files.length > 0) {
      try {
        const res = await fetch('/api/files', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            files: files.map((f) => ({ dataUrl: f.url, name: f.name, mimeType: f.mimeType })),
          }),
        })
        const data = await res.json()
        if (res.ok) {
          uploadedFiles = data.files.map((f: any) => ({
            id: f.publicId,
            url: f.url,
            type: f.mimeType.startsWith('image/') ? 'image' : 'document',
            name: f.name,
            size: f.bytes,
            mimeType: f.mimeType,
          }))
        }
      } catch (e) {
        console.error('File upload failed', e)
      }
    }

    // Add user message
    const userMessage: Message = {
      conversationId: selectedConversationId || 'new',
      role: 'user',
      content: content || '',
      files: uploadedFiles,
      createdAt: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);

    try {
      await sendMessage(
        content,
        selectedConversationId,
        messages,
        'openai/gpt-4-turbo',
        uploadedFiles
      );
    } catch (error) {
      console.error('Failed to send message:', error);
      setIsWaitingForResponse(false);
      // Add error message to chat
      const errorMessage: Message = {
        conversationId: selectedConversationId || 'new',
        role: 'assistant',
        content: `Error: ${error instanceof Error ? error.message : 'Failed to send message'}`,
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    }
  };

  const handleEditMessage = async (messageId: string, newContent: string) => {
    const updatedMessages = messages.map((msg) =>
      msg._id === messageId ? { ...msg, content: newContent, editedAt: new Date() } : msg
    );
    
    const editedIndex = updatedMessages.findIndex((msg) => msg._id === messageId);
    
    const messagesUpToEdit = updatedMessages.slice(0, editedIndex + 1);
    
    setMessages(messagesUpToEdit);

    // Regenerate response
    if (editedIndex >= 0 && messagesUpToEdit[editedIndex].role === 'user') {
      try {
        await sendMessage(
          newContent,
          selectedConversationId,
          messagesUpToEdit.slice(0, -1),
          'openai/gpt-4-turbo',
          messagesUpToEdit[editedIndex].files
        );
      } catch (error) {
        console.error('Failed to regenerate response:', error);
      }
    }
  };

  const handleNewConversation = async () => {
    setSidebarOpen(false);
    
    // Clean up previous empty conversation if switching away
    const prevConversationId = selectedConversationId;
    if (prevConversationId && messages.length === 0) {
      try {
        await fetch(`/api/conversations/${prevConversationId}`, { method: 'DELETE' });
        setConversations((prev) => prev.filter((c) => c._id !== prevConversationId));
      } catch (e) {
        console.error('Failed to delete empty conversation', e);
      }
    }
    
    // Create on server to get an id
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'New chat' }),
      })
      const data = await res.json()
      if (res.ok) {
        setSelectedConversationId(data.conversation._id)
        setConversations((prev) => [data.conversation, ...prev])
        setMessages([])
        // Scroll input into view on mobile after new chat is created
        if (!isDesktop && inputContainerRef.current) {
          setTimeout(() => {
            const rect = inputContainerRef.current?.getBoundingClientRect();
            if (rect) {
              const scrollY = window.scrollY + rect.top - (window.innerHeight / 2) + (rect.height / 2);
              window.scrollTo({ top: scrollY, behavior: 'smooth' });
            }
          }, 100);
        }
      }
    } catch (e) {
      console.error('Failed to create conversation', e)
    }
  };

  const handleSelectConversation = async (id: string) => {
    // Clean up previous empty conversation if switching away
    const prevConversationId = selectedConversationId;
    if (prevConversationId && prevConversationId !== id && messages.length === 0) {
      try {
        await fetch(`/api/conversations/${prevConversationId}`, { method: 'DELETE' });
        setConversations((prev) => prev.filter((c) => c._id !== prevConversationId));
      } catch (e) {
        console.error('Failed to delete empty conversation', e);
      }
    }
    
    setSelectedConversationId(id);
    setSidebarOpen(false);
    setIsLoadingMessages(true);
    setMessages([]); // Clear messages while loading
    
    try {
      const res = await fetch(`/api/messages?conversationId=${id}`)
      const data = await res.json()
      if (res.ok) {
        setMessages(data.messages)
        if (!isDesktop && inputContainerRef.current) {
          setTimeout(() => {
            const rect = inputContainerRef.current?.getBoundingClientRect();
            if (rect) {
              const scrollY = window.scrollY + rect.top - (window.innerHeight / 2) + (rect.height / 2);
              window.scrollTo({ top: scrollY, behavior: 'smooth' });
            }
          }, 100);
        }
      }
    } catch (e) {
      console.error('Failed to load messages', e)
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setConversations((prev) => prev.filter((conv) => conv._id !== id))
        if (selectedConversationId === id) {
          setSelectedConversationId(undefined)
          setMessages([])
        }
      }
    } catch (e) {
      console.error('Failed to delete conversation', e)
    }
  };

  return (
    <div className="flex h-screen text-white overflow-hidden bg-[#0a0a0a]">
      {/* Mobile Sidebar Toggle */}
      {mounted && !isDesktop && (
        <div className="lg:hidden fixed top-4 left-4 z-50">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="bg-white/10 text-white hover:bg-white/20"
            aria-label="Toggle sidebar"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      )}

      {/* Desktop Sidebar */}
      {mounted && isDesktop && (
        <div className={`hidden lg:block transition-all duration-200 shrink-0 ${desktopCollapsed ? 'lg:w-0 overflow-hidden' : 'lg:w-auto'}`}>
          <Sidebar
            conversations={conversations}
            selectedConversationId={selectedConversationId}
            onNewConversation={handleNewConversation}
            onSelectConversation={handleSelectConversation}
            onDeleteConversation={handleDeleteConversation}
            onRenameConversation={async (id, title) => {
              try {
                const res = await fetch(`/api/conversations/${id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ title }),
                })
                if (res.ok) {
                  setConversations((prev) => prev.map((c) => (c._id === id ? { ...c, title } : c)))
                }
              } catch (e) {
                console.error('Failed to rename conversation', e)
              }
            }}
          />
        </div>
      )}

      {/* Mobile Sidebar Overlay */}
      {mounted && !isDesktop && sidebarOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/50 z-40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 z-50">
            <Sidebar
              conversations={conversations}
              selectedConversationId={selectedConversationId}
              onNewConversation={handleNewConversation}
              onSelectConversation={handleSelectConversation}
              onDeleteConversation={handleDeleteConversation}
              isMobile={true}
              onClose={() => setSidebarOpen(false)}
            />
          </div>
        </>
      )}

      {/* Desktop Collapse Toggle */}
      {mounted && isDesktop && (
        <div className="hidden lg:block fixed top-3 left-3 z-50">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDesktopCollapsed(!desktopCollapsed)}
            className="h-8 w-8 bg-white/5 border border-white/10 rounded-md text-white hover:bg-white/10"
            aria-label={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {desktopCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </Button>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#151515]">
        {/* Messages Area */}
        <ScrollArea className="flex-1" ref={scrollAreaRef}>
          <div className="max-w-3xl mx-auto w-full">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] py-12 px-4">
                <h1 className="text-4xl font-semibold mb-8 text-center">
                  How can I help you today?
                </h1>
                {/* Centered Input when no messages */}
                <div ref={inputContainerRef} className="w-full max-w-2xl px-4">
                  {errorBanner && (
                    <div className="mb-2 px-4 py-2 text-red-400 bg-red-500/10 border border-red-500/30 rounded-md text-sm">
                      {errorBanner}
                    </div>
                  )}
                  <div className="border border-white/10 rounded-2xl bg-[#0f0f0f]">
                    <ChatInput onSend={handleSend} disabled={isApiStreaming} />
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {/* Show skeleton loaders when loading messages */}
                {isLoadingMessages ? (
                  <MessageSkeleton count={3} />
                ) : (
                  <>
                    {messages.map((message, index) => (
                      <ChatMessage
                        key={message._id || index}
                        message={message}
                        onEdit={handleEditMessage}
                        isStreaming={false}
                      />
                    ))}
                    {/* Show typing indicator when waiting for response but not streaming yet */}
                    {(isWaitingForResponse || isApiStreaming) && !streamingContent && (
                      <TypingIndicator />
                    )}
                    {/* Streaming message */}
                    {isApiStreaming && streamingContent && (
                      <ChatMessage
                        message={{
                          conversationId: selectedConversationId || 'new',
                          role: 'assistant',
                          content: streamingContent,
                          createdAt: new Date(),
                        }}
                        isStreaming={true}
                      />
                    )}
                  </>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area - Only shown when there are messages */}
        {messages.length > 0 && (
          <>
            {errorBanner && (
              <div className="px-4 py-2 text-red-400 bg-red-500/10 border-t border-red-500/30 text-sm">
                {errorBanner}
              </div>
            )}
            <div ref={inputContainerRef} className="sticky bottom-0 border-t border-white/10 bg-[#0f0f0f]">
              <ChatInput onSend={handleSend} disabled={isApiStreaming} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

