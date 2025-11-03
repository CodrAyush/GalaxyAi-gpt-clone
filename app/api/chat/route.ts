import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { streamChatCompletion } from '@/lib/api/openrouter';
import { insertMessage, createConversation } from '@/lib/db/conversations'
import { trimMessagesToFit } from '@/lib/utils/tokens';
import { extractTextFromUrl, truncateForModel } from '@/lib/files/extract'
import { getRelevantContext, addMemory } from '@/lib/api/mem0';
import { Message } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ChatRequest {
  message: string;
  conversationId?: string;
  messages?: Message[];
  model?: string;
  files?: Array<{
    url: string;
    type: string;
    name: string;
  }>;
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: ChatRequest = await req.json();
    let { message, messages = [], model = 'openai/gpt-4o-mini', files, conversationId } = body;

    if (!message && (!files || files.length === 0)) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // Get API key from environment
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'OpenRouter API key not configured' },
        { status: 500 }
      );
    }

    // If files not explicitly provided on edit, reuse attachments from the last user message
    let effectiveFiles: any[] | undefined = (files as any[] | undefined)
    if ((!effectiveFiles || effectiveFiles.length === 0) && Array.isArray(messages) && messages.length > 0) {
      const last = (messages as any[])[messages.length - 1]
      if (last && last.role === 'user' && Array.isArray((last as any).files) && (last as any).files.length > 0) {
        effectiveFiles = (last as any).files
      }
    }

    // Create conversation if missing
    if (!conversationId || conversationId === 'new') {
      const firstTitle = (message || 'New chat').slice(0, 60)
      const conv = await createConversation(userId, firstTitle)
      conversationId = conv._id
    }

    // Ensure conversationId is a string
    if (!conversationId || typeof conversationId !== 'string') {
      return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 });
    }

    // Save the user message immediately
    await insertMessage(userId, conversationId, {
      role: 'user',
      content: message || '',
      files: effectiveFiles || undefined,
      createdAt: new Date(),
    })

    // Get relevant context from mem0 (works alongside MongoDB)
    const mem0Context = await getRelevantContext(userId, message || '', 3);
    
    // Prepare messages for OpenRouter
    const openRouterMessages: Array<{
      role: 'user' | 'assistant' | 'system';
      content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
    }> = [];

    // Add system message with mem0 context if available
    if (mem0Context) {
      openRouterMessages.push({
        role: 'system',
        content: `Previous conversation context:\n${mem0Context}\n\nUse this context to provide more personalized and relevant responses.`,
      });
    }

    // Add conversation history (trimmed to fit context window)
    const historicalMessages = messages.map((msg) => ({
      role: msg.role as 'user' | 'assistant' | 'system',
      content: msg.content,
    }));

    const trimmedMessages = trimMessagesToFit(historicalMessages, model);
    for (const msg of trimmedMessages) {
      openRouterMessages.push({
        role: msg.role as 'user' | 'assistant' | 'system',
        content: msg.content,
      });
    }

    // Build current user message with files if any
    if (effectiveFiles && effectiveFiles.length > 0) {
      const contentParts: Array<{ type: string; text?: string; image_url?: { url: string } }> = [];
      
      // Add text if message exists
      if (message) {
        contentParts.push({ type: 'text', text: message });
      }

      // Add images or extracted text from documents
      for (const file of effectiveFiles as any[]) {
        const mime = (file as any).mimeType || (file as any).type || ''
        if (typeof mime === 'string' && mime.startsWith('image/')) {
          contentParts.push({ type: 'image_url', image_url: { url: file.url } })
        } else if (mime) {
          const extracted = await extractTextFromUrl(file.url, mime)
          if (extracted) {
            const limited = truncateForModel(extracted)
            contentParts.push({
              type: 'text',
              text: `File: ${file.name}\n\n${limited}`,
            })
          }
        }
      }

      openRouterMessages.push({
        role: 'user',
        content: contentParts.length === 1 && contentParts[0].type === 'text'
          ? contentParts[0].text!
          : contentParts,
      });
    } else {
      // Just text message
      openRouterMessages.push({
        role: 'user',
        content: message,
      });
    }

    // Stream the response
    const openRouterStream = await streamChatCompletion(openRouterMessages, model, apiKey);

    // Create a transform stream to format as SSE
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        // Send conversationId in the first message so frontend can update sidebar
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ conversationId })}\n\n`));
        
        const reader = openRouterStream.getReader();
        const decoder = new TextDecoder();

        try {
          let accumulated = ''
          while (true) {
            const { done, value } = await reader.read();
            
            if (done) {
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
              controller.close();
              // Persist assistant message at the end
              if (accumulated) {
                await insertMessage(userId, conversationId, {
                  role: 'assistant',
                  content: accumulated,
                  files: undefined,
                  createdAt: new Date(),
                });

                // Add to mem0 for future context (works alongside MongoDB)
                // Store the last exchange (user message + assistant response)
                const conversationPair = [
                  { role: 'user', content: message || '' },
                  { role: 'assistant', content: accumulated },
                ];
                await addMemory(userId, conversationPair, {
                  conversationId,
                  timestamp: new Date().toISOString(),
                });
              }
              break;
            }

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6).trim();
                // forward to client
                controller.enqueue(encoder.encode(`data: ${data}\n`));
                // accumulate assistant text for DB persistence
                if (data && data !== '[DONE]') {
                  try {
                    const json = JSON.parse(data);
                    const delta = json?.choices?.[0]?.delta;
                    const content = delta?.content ?? json?.choices?.[0]?.message?.content ?? '';
                    if (content) accumulated += content;
                  } catch {}
                }
              } else if (line.trim()) {
                controller.enqueue(encoder.encode(`data: ${line}\n`));
              }
            }
          }
        } catch (error) {
          controller.error(error);
        }
      },
    });

    // Return streaming response
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

