export interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: Date;
}

export interface Conversation {
  _id?: string;
  userId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Message {
  _id?: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  files?: FileAttachment[];
  createdAt: Date;
  editedAt?: Date;
}

export interface FileAttachment {
  id: string;
  url: string;
  type: 'image' | 'document';
  name: string;
  size: number;
  mimeType: string;
}

export interface ChatRequest {
  message: string;
  conversationId?: string;
  files?: FileAttachment[];
  model?: string;
}

export interface ChatResponse {
  message: string;
  conversationId: string;
  messageId: string;
}

