import test from 'node:test';
import assert from 'node:assert/strict';
import { GET, POST } from '../api/review.js';

const post = body => POST(new Request('http://x/api/review', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }));
const realFetch = globalThis.fetch;
const gemini = replies => { let n = 0; const calls = []; globalThis.fetch = async (url, o) => { calls.push({ url, body: JSON.parse(o.body) }); const r = replies[Math.min(n++, replies.length - 1)]; return typeof r === 'number' ? new Response('{}', { status: r }) : Response.json({ candidates: [{ content: { parts: [{ text: typeof r === 'string' ? r : JSON.stringify(r) }] } }] }); }; return calls; };
test.afterEach(() => { globalThis.fetch = realFetch; delete process.env.GEMINI_API_KEY; });

test('without a key the site says AI is off', async () => {
  assert.deepEqual(await (await GET()).json(), { ai: false });
  assert.equal((await post({ text: 'a website' })).status, 503);
});

test('bad input is refused before any AI call', async () => {
  process.env.GEMINI_API_KEY = 'k'; const calls = gemini([{ items: [] }]);
  for (const b of ['not json', {}, { text: '' }, { text: 5 }, { text: 'x'.repeat(12001) }]) assert.equal((await post(b)).status, 400);
  assert.equal(calls.length, 0);
});

test('unknown topics and stances from the AI are dropped', async () => {
  process.env.GEMINI_API_KEY = 'k';
  gemini([{ items: [{ quote: 'website', topic: 'deliverable', stance: 'wanted' }, { quote: 'x', topic: 'price', stance: 'wanted' }, { quote: 'y', topic: 'look', stance: 'confirmed' }, null] }]);
  assert.deepEqual((await (await post({ text: 'a website' })).json()).items, [{ quote: 'website', topic: 'deliverable', stance: 'wanted', conflicts_with: [] }]);
});

test('a busy model falls through to the next one; the other JSON format is tried after a 400', async () => {
  process.env.GEMINI_API_KEY = 'k';
  let calls = gemini([429, { items: [] }]); assert.equal((await post({ text: 'a website' })).status, 200); assert.notEqual(calls[0].url, calls[1].url);
  calls = gemini([400, { items: [] }]); assert.equal((await post({ text: 'a website' })).status, 200); assert.equal(calls[0].url, calls[1].url); assert.ok(calls[0].body.generationConfig.responseMimeType && calls[1].body.generationConfig.responseFormat);
});

test('the reason for a failure is given as codes only, and the key is tidied', async () => {
  process.env.GEMINI_API_KEY = ' "abc"\n'; let sent;
  globalThis.fetch = async (u, o) => { sent = o.headers['x-goog-api-key']; return Response.json({ error: { status: 'RESOURCE_EXHAUSTED', message: 'quoted client words' } }, { status: 429 }); };
  const r = await (await post({ text: 'a website' })).json();
  assert.equal(sent, 'abc'); assert.match(r.tried, /3\.5-flash-lite: 429 RESOURCE_EXHAUSTED/); assert.ok(!r.tried.includes('client'));
});

test('when Gemini fails or sends nonsense, the page gets a clear error', async () => {
  process.env.GEMINI_API_KEY = 'k';
  gemini([503]); assert.equal((await post({ text: 'a website' })).status, 502);
  const logged = [], real = console.error; console.error = (...a) => logged.push(a.join(' '));
  gemini(['secret client words']); const r = await post({ text: 'a website' }); console.error = real;
  assert.equal(r.status, 502); assert.ok(!logged.join().includes('secret'));
});

test('one address gets at most 20 reviews a minute, and others are not affected', async () => {
  process.env.GEMINI_API_KEY = 'k'; gemini([{ items: [] }]);
  const send = (address, text = 'a website') => POST(new Request('http://x/api/review', { method: 'POST', headers: address ? { 'x-forwarded-for': address } : {}, body: JSON.stringify({ text }) })).then(r => r.status);
  assert.equal(await send('1.1.1.1', ''), 400);                       // a refused message does not count
  for (let n = 0; n < 20; n++) assert.equal(await send('1.1.1.1'), 200);
  assert.equal(await send('1.1.1.1'), 429); assert.equal(await send('2.2.2.2'), 200);
  for (let n = 0; n < 25; n++) assert.equal(await send(''), 200);      // your own computer
});
