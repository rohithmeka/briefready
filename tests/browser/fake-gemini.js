// Stands in for Gemini during browser tests. GET /mode/down, /mode/junk, /mode/old, /mode/slow or /mode/ok changes how it behaves.
import http from 'node:http';
let mode = 'ok'; const seen = [];
const w = (quote, topic, stance = 'wanted') => ({ quote, topic, stance, conflicts_with: [] });
// The last row is invented on purpose. The page must throw it away.
const items = [w('website for our bakery', 'deliverable'), w('modern', 'look', 'unsure'), w('ASAP', 'deadline', 'unsure'), w('Home, menu and contact', 'page_list'), w('order cakes', 'features'), w('Maybe a blog later', 'features', 'later'), w('I’ll send the photos', 'content'), w('secure payment gateway', 'features')];
http.createServer(async (req, res) => {
  if (req.url.startsWith('/mode/')) { mode = req.url.slice(6); return res.end(mode); }
  if (req.url === '/seen') return res.end(JSON.stringify(seen));
  let body = ''; for await (const part of req) body += part;
  const sent = JSON.parse(body); seen.push(sent.contents[0].parts[0].text);
  if (mode === 'down') return res.writeHead(503).end('{}');
  if (mode === 'old' && sent.generationConfig.responseMimeType) return res.writeHead(400).end('{}');
  if (mode === 'slow') await new Promise(r => setTimeout(r, 3000));
  res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: mode === 'junk' ? 'not json' : JSON.stringify({ items }) }] } }] }));
}).listen(4010);
