const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');

test('GET / and GET /health endpoints return expected responses', async () => {
  const server = spawn('node', ['index.js'], {
    env: { ...process.env, PORT: '3001' }
  });

  await new Promise((resolve) => setTimeout(resolve, 1000));

  try {
    const rootRes = await fetch('http://localhost:3001/');
    assert.equal(rootRes.status, 200);
    const rootText = await rootRes.text();
    assert.ok(rootText.includes('Hello!'), 'Root endpoint should return welcome text');

    const healthRes = await fetch('http://localhost:3001/health');
    assert.equal(healthRes.status, 200);
    const healthData = await healthRes.json();
    assert.equal(healthData.status, 'OK');
  } finally {
    server.kill();
  }
});
