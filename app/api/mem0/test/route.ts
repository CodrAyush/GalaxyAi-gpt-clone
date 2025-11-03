import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { addMemory, getMemories, searchMemories, getRelevantContext } from '@/lib/api/mem0';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Test endpoint to verify mem0 integration
 * GET /api/mem0/test - Check if mem0 is configured and working
 * POST /api/mem0/test - Add a test memory and verify retrieval
 */
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const hasApiKey = !!process.env.MEM0_API_KEY;
    const baseUrl = process.env.MEM0_BASE_URL || 'https://api.mem0.ai/v1';

    // Try to get existing memories
    const memories = await getMemories(userId, 5);

    return NextResponse.json({
      configured: hasApiKey,
      apiKeyPresent: hasApiKey,
      baseUrl,
      existingMemoriesCount: memories.length,
      memories: memories.slice(0, 3), // Return first 3 for preview
      status: hasApiKey ? 'active' : 'not_configured',
      message: hasApiKey 
        ? 'mem0 is configured and working!' 
        : 'MEM0_API_KEY not found in environment variables',
    });
  } catch (error) {
    return NextResponse.json(
      {
        configured: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        status: 'error',
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { action, testMessage } = body;

    switch (action) {
      case 'add':
        // Add a test memory - using the same format that worked before
        const testMessages = [
          { role: 'user', content: testMessage || 'This is a test message to verify mem0 integration.' },
          { role: 'assistant', content: 'mem0 is working correctly! This memory has been stored successfully.' },
        ];
        
        const addedMemory = await addMemory(userId, testMessages, {
          test: true,
          timestamp: new Date().toISOString(),
        });

        if (!addedMemory) {
          console.error('mem0 test endpoint: addMemory returned null');
          return NextResponse.json({
            success: false,
            message: 'Failed to add memory. Check server console logs for detailed error messages.',
            troubleshooting: {
              checkApiKey: 'Verify MEM0_API_KEY is correct in .env file',
              checkServerLogs: 'Look for logs starting with "mem0 addMemory:" in your terminal/server console',
              checkUrl: `Verify base URL: 'https://api.mem0.ai/v1'}`,
              possibleIssues: [
                'API key might be invalid or expired',
                'API endpoint might be incorrect',
                'Request format might not match mem0 API expectations',
                'Check mem0.ai dashboard to verify your API key is active',
              ],
            },
          }, { status: 500 });
        }

        return NextResponse.json({
          success: true,
          message: 'Test memory added successfully!',
          memory: addedMemory,
        });

      case 'search':
        // Search for memories
        const query = testMessage || 'test';
        const searchResults = await searchMemories(userId, query, 5);
        
        return NextResponse.json({
          success: true,
          query,
          resultsCount: searchResults.length,
          results: searchResults,
        });

      case 'context':
        // Get relevant context
        const contextQuery = testMessage || 'test message';
        const context = await getRelevantContext(userId, contextQuery, 3);
        
        return NextResponse.json({
          success: true,
          query: contextQuery,
          context: context || 'No relevant context found.',
          hasContext: !!context,
        });

      default:
        return NextResponse.json(
          { error: 'Invalid action. Use: add, search, or context' },
          { status: 400 }
        );
    }
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
