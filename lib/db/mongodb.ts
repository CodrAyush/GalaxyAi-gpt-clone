import { MongoClient } from 'mongodb';

let client: MongoClient;
let clientPromise: Promise<MongoClient> | null = null;

function getClientPromise(): Promise<MongoClient> {
  // Return cached promise if it exists
  if (clientPromise) {
    return clientPromise;
  }

  const uri = process.env.MONGODB_URI;

  if (!uri) {
    const error = new Error('Please add your Mongo URI to .env file (MONGODB_URI)');
    clientPromise = Promise.reject(error);
    return clientPromise;
  }

  if (process.env.NODE_ENV === 'development') {
    let globalWithMongo = global as typeof globalThis & {
      _mongoClientPromise?: Promise<MongoClient>;
    };

    if (!globalWithMongo._mongoClientPromise) {
      client = new MongoClient(uri);
      globalWithMongo._mongoClientPromise = client.connect();
    }
    clientPromise = globalWithMongo._mongoClientPromise;
    return clientPromise;
  } else {
    // In production mode
    client = new MongoClient(uri);
    clientPromise = client.connect();
    return clientPromise;
  }
}

export async function getDb() {
  try {
    const client = await getClientPromise();
    const dbName = process.env.MONGODB_DB || 'galaxy_chat';
    return client.db(dbName);
  } catch (error) {
    // Re-throw with a clearer message if MongoDB URI is missing
    if (error instanceof Error && error.message.includes('MONGODB_URI')) {
      throw new Error('MongoDB URI not configured. Please set MONGODB_URI in your .env file.');
    }
    throw error;
  }
}

// Lazy initialization - only connect when actually needed
export default function mongoClientPromise() {
  return getClientPromise();
}

