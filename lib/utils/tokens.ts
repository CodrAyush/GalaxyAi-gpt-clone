export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function countMessageTokens(message: { role: string; content: string }): number {
  // System message overhead + content
  const roleOverhead = 5; // tokens for role designation
  const contentTokens = estimateTokens(message.content);
  return roleOverhead + contentTokens;
}

export function getModelContextLimit(model: string): number {
  // Common model context limits
  const limits: Record<string, number> = {
    'gpt-4-turbo': 128000,
    'gpt-4': 8192,
    'gpt-3.5-turbo': 16385,
    'claude-3-opus': 200000,
    'claude-3-sonnet': 200000,
    'claude-3-haiku': 200000,
    'llama-3-70b': 8192,
    'llama-3-8b': 8192,
  };

  // Try to match model name
  const modelLower = model.toLowerCase();
  for (const [key, limit] of Object.entries(limits)) {
    if (modelLower.includes(key.toLowerCase())) {
      return limit;
    }
  }

  // Default to a safe limit
  return 8192;
}

export function trimMessagesToFit(
  messages: Array<{ role: 'user' | 'assistant' | 'system' | string; content: string }>,
  model: string,
  maxTokens: number = 0
): Array<{ role: 'user' | 'assistant' | 'system'; content: string }> {
  const contextLimit = maxTokens || getModelContextLimit(model);
  const systemMessages = messages.filter((m) => m.role === 'system') as Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
  const nonSystemMessages = messages.filter((m) => m.role !== 'system') as Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;

  // Always keep system messages
  let totalTokens = systemMessages.reduce((sum, m) => sum + countMessageTokens(m), 0);

  // Keep recent messages that fit
  const trimmedMessages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }> = [...systemMessages];
  
  // Start from the most recent messages and work backwards
  for (let i = nonSystemMessages.length - 1; i >= 0; i--) {
    const message = nonSystemMessages[i];
    const messageTokens = countMessageTokens(message);
    
    if (totalTokens + messageTokens <= contextLimit * 0.9) { // Use 90% of limit as buffer
      trimmedMessages.unshift(message);
      totalTokens += messageTokens;
    } else {
      break;
    }
  }

  return trimmedMessages;
}

