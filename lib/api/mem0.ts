// mem0 integration for conversation memory
// Uses mem0 REST API directly per official documentation: https://docs.mem0.ai/api-reference/memory/add-memories
// Note: SDK was returning empty results, so using direct REST API calls

export interface Memory {
  id: string;
  user_id: string;
  content: string;
  metadata?: Record<string, any>;
  created_at: Date;
}

function getMem0Config() {
  const apiKey = process.env.MEM0_API_KEY;
  if (!apiKey) {
    return null;
  }
  
  return {
    apiKey: apiKey.startsWith('Token ') ? apiKey : `Token ${apiKey}`,
    baseUrl: (process.env.MEM0_BASE_URL || 'https://api.mem0.ai/v1').replace(/\/$/, ''),
  };
}

/**
 * Add a memory/context to mem0 for a user
 * @param userId - User identifier
 * @param messages - Conversation messages to store
 * @param metadata - Optional metadata (e.g., conversationId)
 */
export async function addMemory(
  userId: string,
  messages: Array<{ role: string; content: string }>,
  metadata?: Record<string, any>
): Promise<Memory | null> {
  const config = getMem0Config();
  if (!config) {
    return null;
  }

  try {
    const url = `${config.baseUrl}/memories/`;
    
    // Try minimal request first - just messages and user_id
    // Some parameters might cause issues with certain account types
    const requestBody: any = {
      messages,
      user_id: userId,
      version: 'v2',
    };
    
    if (metadata) {
      requestBody.metadata = metadata;
    }

    console.log('mem0 addMemory: POST to', url);
    console.log('mem0 addMemory: Request body', JSON.stringify(requestBody, null, 2));

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': config.apiKey,
      },
      body: JSON.stringify(requestBody),
    });

    console.log('mem0 addMemory: Response status', response.status, response.statusText);

    const responseText = await response.text();
    console.log('mem0 addMemory: Response body', responseText);

    if (!response.ok) {
      let errorData;
      try {
        errorData = JSON.parse(responseText);
      } catch {
        errorData = responseText;
      }
      console.error('mem0 addMemory: API error', {
        status: response.status,
        error: errorData,
      });
      return null;
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error('mem0 addMemory: Failed to parse JSON', e, responseText);
      return null;
    }

    console.log('mem0 addMemory: Parsed data', JSON.stringify(data, null, 2));

    // v1.1 format returns {results: [...]}, v1.0 returns array directly
    const results = data.results || (Array.isArray(data) ? data : []);

    if (results.length === 0) {
      console.error('mem0 addMemory: Empty results array. Full response:', JSON.stringify(data, null, 2));
      console.log('mem0 addMemory: Memory might be processing asynchronously. Trying to wait and retrieve...');
      
      // If async, memory might be created but not returned immediately
      // Try retrieving it after a short delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Try to get the most recent memory
      const memories = await getMemories(userId, 5);
      if (memories.length > 0) {
        // Find the most recent memory (should be the one we just created)
        const latestMemory = memories[0];
        console.log('mem0 addMemory: Found memory after waiting:', latestMemory);
        
        // If content is empty or just '[]', try waiting a bit more for processing
        if (!latestMemory.content || latestMemory.content === '[]') {
          console.log('mem0 addMemory: Memory content still processing, waiting a bit more...');
          await new Promise(resolve => setTimeout(resolve, 3000));
          const updatedMemories = await getMemories(userId, 1);
          if (updatedMemories.length > 0 && updatedMemories[0].content && updatedMemories[0].content !== '[]') {
            return updatedMemories[0];
          }
        }
        
        // Return the memory even if content is still processing - it will update later
        return latestMemory;
      }
      
      console.error('mem0 addMemory: Still no memory after waiting. This might be an API key or account limitation.');
      return null;
    }

    const memory = results[0];
    console.log('mem0 addMemory: First memory', JSON.stringify(memory, null, 2));

    // Response format: {id, data: {memory}, event}
    return {
      id: memory.id || '',
      user_id: userId,
      content: memory.data?.memory || memory.content || JSON.stringify(messages),
      metadata: memory.metadata || metadata,
      created_at: new Date(),
    };
  } catch (error) {
    console.error('mem0 addMemory: Exception', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    return null;
  }
}

/**
 * Get all memories for a user
 */
export async function getMemories(
  userId: string,
  limit: number = 10
): Promise<Memory[]> {
  const config = getMem0Config();
  if (!config) {
    return [];
  }

  try {
    const url = `${config.baseUrl}/memories/?user_id=${encodeURIComponent(userId)}&limit=${limit}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': config.apiKey,
      },
    });

    if (!response.ok) {
      console.error('mem0 getMemories: API error', response.status, await response.text());
      return [];
    }

    const data = await response.json();
    const items = Array.isArray(data) ? data : (data.results || []);
    
    return items.map((item: any) => {
      // Extract memory content - mem0 stores it in data.memory field
      let content = '';
      
      // Try different possible locations for memory content
      if (item.data?.memory && item.data.memory !== '[]') {
        content = typeof item.data.memory === 'string' 
          ? item.data.memory 
          : JSON.stringify(item.data.memory);
      } else if (item.memory && item.memory !== '[]') {
        content = typeof item.memory === 'string' 
          ? item.memory 
          : JSON.stringify(item.memory);
      } else if (item.content && item.content !== '[]') {
        content = item.content;
      } else if (item.messages && Array.isArray(item.messages) && item.messages.length > 0) {
        // Fallback to messages if available
        content = JSON.stringify(item.messages);
      }
      
      // If still empty or just '[]', memory is still processing
      if (!content || content === '[]' || content.trim() === '') {
        // Try to construct from messages if they exist in the item
        if (item.data?.messages && Array.isArray(item.data.messages)) {
          content = JSON.stringify(item.data.messages);
        } else {
          content = 'Memory is being processed...';
        }
      }
      
      return {
        id: item.id || '',
        user_id: userId,
        content,
        metadata: item.metadata || {},
        created_at: new Date(item.created_at || item.timestamp || Date.now()),
      };
    });
  } catch (error) {
    console.error('mem0 getMemories: Exception', error);
    return [];
  }
}

/**
 * Search for relevant memories based on a query
 * @param userId - User identifier
 * @param query - Search query/question
 * @param limit - Maximum number of results
 */
export async function searchMemories(
  userId: string,
  query: string,
  limit: number = 5
): Promise<Memory[]> {
  const config = getMem0Config();
  if (!config) {
    return [];
  }

  try {
    const url = `${config.baseUrl}/memories/search/`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': config.apiKey,
      },
      body: JSON.stringify({
        query,
        user_id: userId,
        limit,
        version: 'v2',
        output_format: 'v1.1',
      }),
    });

    if (!response.ok) {
      console.error('mem0 searchMemories: API error', response.status, await response.text());
      return [];
    }

    const data = await response.json();
    const items = Array.isArray(data) ? data : (data.results || []);
    
    return items.map((item: any) => ({
      id: item.id || '',
      user_id: userId,
      content: item.data?.memory || item.content || JSON.stringify(item.messages || []),
      metadata: item.metadata || {},
      created_at: new Date(item.created_at || item.timestamp || Date.now()),
    }));
  } catch (error) {
    console.error('mem0 searchMemories: Exception', error);
    return [];
  }
}

/**
 * Get relevant context from mem0 for a conversation
 * This retrieves past memories relevant to the current message
 */
export async function getRelevantContext(
  userId: string,
  currentMessage: string,
  limit: number = 3
): Promise<string> {
  const memories = await searchMemories(userId, currentMessage, limit);
  
  if (memories.length === 0) {
    return '';
  }

  // Format memories as context string
  const contextParts = memories.map((mem) => {
    try {
      const parsed = JSON.parse(mem.content);
      if (Array.isArray(parsed)) {
        return parsed.map((msg: any) => 
          `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
        ).join('\n');
      }
    } catch {
      // If not JSON, use content as-is
    }
    return mem.content;
  });

  return contextParts.join('\n\n---\n\n');
}
