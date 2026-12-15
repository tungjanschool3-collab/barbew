import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/teacher-review.js';

function response() {
  return { headers: {}, setHeader(k,v){this.headers[k]=v}, status(n){this.code=n;return this}, json(value){this.body=value;return this} };
}

test('teacher API refuses non-POST requests', async () => {
  const res=response();
  await handler({method:'GET',headers:{}},res);
  assert.equal(res.code,405);
  assert.equal(res.body.error,'method_not_allowed');
});

test('teacher API fails closed if credentials are missing', async () => {
  const oldClient=process.env.GOOGLE_CLIENT_ID,oldKey=process.env.GEMINI_API_KEY;
  delete process.env.GOOGLE_CLIENT_ID;delete process.env.GEMINI_API_KEY;
  try {const res=response();await handler({method:'POST',headers:{}},res);assert.equal(res.code,503);assert.equal(res.body.error,'not_configured');}
  finally {if(oldClient!==undefined)process.env.GOOGLE_CLIENT_ID=oldClient;if(oldKey!==undefined)process.env.GEMINI_API_KEY=oldKey;}
});

test('teacher API rejects missing identity token', async () => {
  const oldClient=process.env.GOOGLE_CLIENT_ID,oldKey=process.env.GEMINI_API_KEY;
  process.env.GOOGLE_CLIENT_ID='test-client';process.env.GEMINI_API_KEY='test-key';
  try {const res=response();await handler({method:'POST',headers:{}},res);assert.equal(res.code,401);assert.equal(res.body.error,'unauthorized');}
  finally {if(oldClient===undefined)delete process.env.GOOGLE_CLIENT_ID;else process.env.GOOGLE_CLIENT_ID=oldClient;if(oldKey===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=oldKey;}
});
