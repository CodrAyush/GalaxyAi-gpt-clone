# mem0 Complete Test Suite

Run these commands in your browser console (while logged in) to test all mem0 operations.

## Quick Test - All Operations

```javascript
// Complete mem0 Test Suite
(async function testAllMem0Operations() {
  console.log('🧪 Starting Complete mem0 Test Suite...\n');
  
  const results = {
    addMemory: false,
    getMemories: false,
    searchMemories: false,
    getRelevantContext: false,
  };
  
  try {
    // Test 1: Add Memory
    console.log('📝 Test 1: Adding a Memory...');
    const addResponse = await fetch('/api/mem0/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add',
        testMessage: 'I am a software developer. I specialize in React, Next.js, and TypeScript. I love building AI-powered applications.'
      })
    });
    const addResult = await addResponse.json();
    console.log('✅ Add Memory:', addResult);
    if (addResult.success && addResult.memory) {
      results.addMemory = true;
      console.log('   ✓ Memory ID:', addResult.memory.id);
      console.log('   ✓ Content:', addResult.memory.content?.substring(0, 100));
    } else {
      console.log('   ✗ Failed:', addResult.message);
    }
    console.log('');
    
    // Wait a bit for memory to process
    console.log('⏳ Waiting 3 seconds for memory to process...\n');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Test 2: Get All Memories
    console.log('📚 Test 2: Getting All Memories...');
    const getResponse = await fetch('/api/mem0/test');
    const getResult = await getResponse.json();
    console.log('✅ Get Memories:', getResult);
    if (getResult.configured && getResult.existingMemoriesCount >= 0) {
      results.getMemories = true;
      console.log('   ✓ Total Memories:', getResult.existingMemoriesCount);
      if (getResult.memories && getResult.memories.length > 0) {
        console.log('   ✓ Sample Memory:', getResult.memories[0].content?.substring(0, 100));
      }
    } else {
      console.log('   ✗ Failed:', getResult.error || 'Not configured');
    }
    console.log('');
    
    // Test 3: Search Memories
    console.log('🔍 Test 3: Searching Memories...');
    const searchResponse = await fetch('/api/mem0/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'search',
        testMessage: 'software developer'
      })
    });
    const searchResult = await searchResponse.json();
    console.log('✅ Search Memories:', searchResult);
    if (searchResult.success && searchResult.resultsCount >= 0) {
      results.searchMemories = true;
      console.log('   ✓ Results Found:', searchResult.resultsCount);
      if (searchResult.results && searchResult.results.length > 0) {
        console.log('   ✓ First Result:', searchResult.results[0].content?.substring(0, 100));
      }
    } else {
      console.log('   ✗ Failed:', searchResult.message || 'No results');
    }
    console.log('');
    
    // Test 4: Get Relevant Context
    console.log('💬 Test 4: Getting Relevant Context...');
    const contextResponse = await fetch('/api/mem0/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'context',
        testMessage: 'What technologies do I work with?'
      })
    });
    const contextResult = await contextResponse.json();
    console.log('✅ Get Context:', contextResult);
    if (contextResult.success !== undefined) {
      results.getRelevantContext = true;
      console.log('   ✓ Has Context:', contextResult.hasContext);
      if (contextResult.context && contextResult.context !== 'No relevant context found.') {
        console.log('   ✓ Context:', contextResult.context.substring(0, 150) + '...');
      }
    } else {
      console.log('   ✗ Failed:', contextResult.error || 'Unknown error');
    }
    console.log('');
    
    // Summary
    console.log('📊 Test Summary:');
    console.log('   ✅ Add Memory:', results.addMemory ? 'PASS ✓' : 'FAIL ✗');
    console.log('   ✅ Get Memories:', results.getMemories ? 'PASS ✓' : 'FAIL ✗');
    console.log('   ✅ Search Memories:', results.searchMemories ? 'PASS ✓' : 'FAIL ✗');
    console.log('   ✅ Get Relevant Context:', results.getRelevantContext ? 'PASS ✓' : 'FAIL ✗');
    console.log('');
    
    const allPassed = Object.values(results).every(r => r === true);
    if (allPassed) {
      console.log('🎉 All mem0 operations are working correctly!');
    } else {
      console.log('⚠️  Some operations failed. Check the details above.');
    }
    
  } catch (error) {
    console.error('❌ Test Error:', error);
  }
})();
```

## Individual Tests

### Test 1: Add Memory
```javascript
fetch('/api/mem0/test', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'add',
    testMessage: 'I love Python programming and machine learning'
  })
})
  .then(r => r.json())
  .then(console.log)
  .catch(console.error);
```

### Test 2: Check Configuration & Get Memories
```javascript
fetch('/api/mem0/test')
  .then(r => r.json())
  .then(data => {
    console.log('Configured:', data.configured);
    console.log('Memories Count:', data.existingMemoriesCount);
    console.log('Memories:', data.memories);
  })
  .catch(console.error);
```

### Test 3: Search Memories
```javascript
fetch('/api/mem0/test', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'search',
    testMessage: 'Python'
  })
})
  .then(r => r.json())
  .then(console.log)
  .catch(console.error);
```

### Test 4: Get Relevant Context
```javascript
fetch('/api/mem0/test', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'context',
    testMessage: 'What programming languages do I like?'
  })
})
  .then(r => r.json())
  .then(console.log)
  .catch(console.error);
```

## Expected Results

### ✅ Success Criteria:
- **Add Memory**: Returns `{success: true, memory: {...}}` with a memory ID
- **Get Memories**: Returns `{configured: true, existingMemoriesCount: N}` 
- **Search Memories**: Returns `{success: true, resultsCount: N, results: [...]}`
- **Get Relevant Context**: Returns `{success: true, hasContext: true, context: "..."}`

### ⚠️ Notes:
- Memories are processed asynchronously, so content might show "Memory is being processed..." initially
- It may take a few seconds for memory content to be fully processed
- If search returns 0 results, try adding more memories first

