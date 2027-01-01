// Checks the published site with the real Gemini. Usage: npm run check-live https://your-site.vercel.app
// Needs no key here: the site uses its own. Writes docs/LIVE_CHECK_SCRIPT.md.
import { writeFile } from 'node:fs/promises';
import { review, standing } from '../public/rules.js';

const site = (process.argv[2] || '').replace(/\/+$/, '');
if (!/^https?:\/\//.test(site)) { console.log('Add the address, for example: npm run check-live https://your-site.vercel.app'); process.exit(1); }
const rows = [], check = (ok, what, note = '') => { rows.push(`| ${what} | ${ok ? 'Pass' : '**FAIL**'} | ${note} |`); console.log(ok ? 'PASS' : 'FAIL', what, note); if (!ok) process.exitCode = 1; };
const post = body => fetch(site + '/api/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const text = 'Hi! We need a modern website for our bakery, ASAP. Home, menu and contact pages. People should be able to order cakes. Maybe a blog later. I’ll send the photos.';
let list = '';
try {
  check((await fetch(site + '/')).ok, 'The page opens');
  check((await fetch(site + '/rules.js')).ok, 'The rules file loads');
  check((await (await fetch(site + '/api/review')).json()).ai === true, 'The AI key is set');
  check((await post({ text: '' })).status === 400, 'An empty message is refused');
  const t0 = Date.now(), r = await post({ text }), d = await r.json(), secs = ((Date.now() - t0) / 1000).toFixed(1);
  check(r.ok, 'Gemini answers the bakery message', r.ok ? `${d.model}, ${secs} seconds` : d.tried || d.error);
  if (r.ok) {
    const items = review(text, d.items), c = standing({ text, type: 'website', items, answers: {} }).counts;
    check(items.filter(i => i.label === 'confirmed').every(i => !/modern|ASAP|order|blog/i.test(i.quote)), 'No unclear phrase is Confirmed', `${c.confirmed} confirmed, ${c.unclear} unclear, ${c.missing} missing (the plan shows 3, 5, 7)`);
    list = `\n## What the real AI marked\n\n| Phrase | Topic | AI said | Final label |\n|---|---|---|---|\n${d.items.map(a => `| ${a.quote} | ${a.topic} | ${a.stance} | ${(items.find(i => i.quote.includes(a.quote) || a.quote.includes(i.quote)) || { label: 'thrown away' }).label} |`).join('\n')}\n`;
  }
} catch (e) { check(false, 'The site could be reached', e.message); }
await writeFile('docs/LIVE_CHECK_SCRIPT.md', `# Live site check\n\n${site}, ${new Date().toISOString()}\n\n| Check | Result | Detail |\n|---|---|---|\n${rows.join('\n')}\n${list}`);
console.log('\nSaved to docs/LIVE_CHECK_SCRIPT.md');
