import { ObjectId } from 'mongodb'
import { getDb } from './mongodb'
import type { Conversation, Message } from '@/types'

export async function listConversations(userId: string): Promise<Conversation[]> {
  const db = await getDb()
  const items = await db
    .collection('conversations')
    .find({ userId })
    .project({ userId: 0 })
    .sort({ updatedAt: -1 })
    .toArray()
  
  // Filter out conversations with no messages and delete them
  const conversationsWithMessages: Conversation[] = []
  const emptyConversationIds: any[] = []
  
  for (const item of items) {
    const messageCount = await db
      .collection('messages')
      .countDocuments({ userId, conversationId: item._id }, { limit: 1 })
    
    if (messageCount > 0) {
      conversationsWithMessages.push({ ...item, _id: item._id.toString() } as Conversation)
    } else {
      emptyConversationIds.push(item._id)
    }
  }
  
  // Delete empty conversations in batch
  if (emptyConversationIds.length > 0) {
    await db.collection('conversations').deleteMany({
      _id: { $in: emptyConversationIds },
      userId
    })
  }
  
  return conversationsWithMessages
}

export async function createConversation(userId: string, title: string): Promise<Conversation> {
  const db = await getDb()
  const now = new Date()
  const doc = { userId, title, createdAt: now, updatedAt: now }
  const res = await db.collection('conversations').insertOne(doc)
  return { _id: res.insertedId.toString(), userId, title, createdAt: now, updatedAt: now }
}

export async function renameConversation(userId: string, id: string, title: string) {
  const db = await getDb()
  await db
    .collection('conversations')
    .updateOne({ _id: new ObjectId(id), userId }, { $set: { title, updatedAt: new Date() } })
}

export async function deleteConversation(userId: string, id: string) {
  const db = await getDb()
  const _id = new ObjectId(id)
  await db.collection('messages').deleteMany({ conversationId: _id, userId })
  await db.collection('conversations').deleteOne({ _id, userId })
}

export async function listMessages(userId: string, conversationId: string): Promise<Message[]> {
  const db = await getDb()
  const items = await db
    .collection('messages')
    .find({ userId, conversationId: new ObjectId(conversationId) })
    .sort({ createdAt: 1 })
    .toArray()
  return items.map((m: any) => ({ ...m, _id: m._id?.toString(), conversationId })) as Message[]
}

export async function insertMessage(
  userId: string,
  conversationId: string,
  message: Pick<Message, 'role' | 'content' | 'files' | 'createdAt' | 'editedAt'>
) {
  const db = await getDb()
  const _id = await db.collection('messages').insertOne({
    userId,
    conversationId: new ObjectId(conversationId),
    ...message,
  })
  await db
    .collection('conversations')
    .updateOne({ _id: new ObjectId(conversationId), userId }, { $set: { updatedAt: new Date() } })
  return _id.insertedId.toString()
}

