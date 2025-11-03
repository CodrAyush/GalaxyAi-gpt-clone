import { useState, useCallback } from 'react';
import { Message, FileAttachment } from '@/types';

interface UseChatStreamOptions {
  onComplete?: (message: Message) => void;
  onError?: (error: Error) => void;
}

export function useChatStream({ onComplete, onError }: UseChatStreamOptions = {}) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');

  const sendMessage = useCallback(
    async (
      message: string,
      conversationId: string | undefined,
      previousMessages: Message[],
      model: string = 'openai/gpt-4-turbo',
      files?: FileAttachment[]
    ) => {
      setIsStreaming(true);
      setStreamingContent('');

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message,
            conversationId,
            messages: previousMessages,
            model,
            files: files?.map((f) => ({
              url: f.url,
              type: f.mimeType,
              name: f.name,
            })),
          }),
        });

        if (!response.ok) {
          let info: any = undefined
          try {
            info = await response.json()
          } catch {}
          const msg = info?.error?.message || info?.message || 'Failed to send message'
          const err: any = new Error(msg)
          err.status = response.status
          err.code = info?.error?.code || info?.code
          err.details = info
          throw err
        }

        if (!response.body) {
          throw new Error('No response body');
        }

        // Try to get conversationId from response headers or initial stream
        let conversationIdFromResponse: string | undefined = conversationId;
        
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let accumulatedContent = '';

        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            break;
          }

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              
              if (data === '[DONE]') {
                setIsStreaming(false);
                
                // Create final message
                const finalMessage: Message = {
                  conversationId: conversationIdFromResponse || conversationId || 'new',
                  role: 'assistant',
                  content: accumulatedContent,
                  createdAt: new Date(),
                };

                onComplete?.(finalMessage);
                setStreamingContent('');
                return finalMessage;
              }
              
              // Check if the stream contains conversationId info
              if (data && data !== '[DONE]') {
                try {
                  const parsed = JSON.parse(data);
                  // If API sends conversationId in stream, capture it
                  if (parsed.conversationId && typeof parsed.conversationId === 'string') {
                    conversationIdFromResponse = parsed.conversationId;
                  }
                } catch {
                  // Not JSON, continue
                }
              }

              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content || '';
                
                if (content) {
                  accumulatedContent += content;
                  setStreamingContent(accumulatedContent);
                }
              } catch (e) {
                // Skip invalid JSON
              }
            }
          }
        }

        setIsStreaming(false);
        const finalMessage: Message = {
          conversationId: conversationIdFromResponse || conversationId || 'new',
          role: 'assistant',
          content: accumulatedContent,
          createdAt: new Date(),
        };

        onComplete?.(finalMessage);
        setStreamingContent('');
        return finalMessage;
      } catch (error) {
        setIsStreaming(false);
        setStreamingContent('');
        const err = error instanceof Error ? error : new Error('Unknown error');
        onError?.(err);
        throw err;
      }
    },
    [onComplete, onError]
  );

  return {
    sendMessage,
    isStreaming,
    streamingContent,
  };
}

