// Runs the labelled messages and counts results. Usage: npm run evaluate [tune|unseen|mixed|fresh|all]
import { writeFile } from 'node:fs/promises';
import { review, standing, locate } from '../public/rules.js';
import { messages } from '../tests/messages.js';
import { mixed } from '../tests/mixed.js';
import { fresh } from '../tests/fresh.js';
import { markPhrases, callGemini } from '../api/review.js';

const set = process.argv[2] || 'tune';
const chosen = set === 'mixed' ? mixed : set === 'fresh' ? fresh : set === 'all' ? messages : set === 'unseen' ? messages.slice(20) : messages.slice(0, 20);
const useAI = !!process.env.GEMINI_API_KEY;
const wait = ms => new Promise(r => setTimeout(r, ms));
// The free plan allows only a few requests a minute, so a refused call waits and tries again.
const patient = async run => { for (let n = 0; ; n++) try { return await run(); } catch (e) { if (n === 3) throw e; console.log('Gemini is busy. Waiting 40 seconds...'); await wait(40000); } };
const overlap = (a, b) => a && b && a.start < b.end && b.start < a.end;

function score(run) {
  const t = { invented: 0, trapsConfirmed: 0, traps: 0, firmRight: 0, firm: 0, found: 0, stated: 0, openFound: 0, open: 0, worstRepeat: 0 }, failures = [];
  for (const { m, items } of run) {
    const sure = items.filter(i => i.label === 'confirmed'), n = chosen.indexOf(m) + 1 + (set === 'unseen' ? 20 : 0), miss = s => failures.push(`#${n} ${s}`);
    for (const i of sure) if (!locate(m.text, i.quote)) { t.invented++; miss('no source: ' + i.quote); }
    for (const q of m.open) {
      const at = locate(m.text, q); t.traps++; t.stated++;
      if (sure.some(i => overlap(i, at))) { t.trapsConfirmed++; miss('confirmed but open: ' + q); }
      if (items.some(i => overlap(i, at))) t.found++; else miss('not found: ' + q);
    }
    for (const [q, side] of m.firm) {
      const at = locate(m.text, q); t.firm++; t.stated++;
      if (sure.some(i => overlap(i, at) && i.side === side)) t.firmRight++; else miss('not confirmed: ' + q);
      if (items.some(i => overlap(i, at))) t.found++; else miss('not found: ' + q);
    }
    const s = standing({ text: m.text, type: 'website', items, answers: {} });
    let repeat = 0;
    for (const d of s.decisions) {
      if (m.settles.includes(d.id)) { if (!d.done) { repeat++; miss('asks again: ' + d.id); } }
      else { t.open++; if (!d.done) t.openFound++; else miss('does not ask: ' + d.id); }
    }
    t.worstRepeat = Math.max(t.worstRepeat, repeat);
  }
  return { t, failures };
}

const pct = (a, b) => `${a} of ${b} (${Math.round(100 * a / b)}%)`;
const table = t => `| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | ${t.invented} | 0 |
| Open phrases labelled Confirmed | ${t.trapsConfirmed} of ${t.traps} | 0 |
| Firm points Confirmed, on the right side | ${pct(t.firmRight, t.firm)} | at least 85% |
| Stated points found, any label | ${pct(t.found, t.stated)} | at least 90% |
| Open decisions found | ${pct(t.openFound, t.open)} | at least 90% |
| Most questions already answered by one message | ${t.worstRepeat} | at most 1 |
`;

let out = `# Test messages: ${set} (${chosen.length})\n\nRun on ${new Date().toISOString()}. Labels were written before any run.\n`;
const words = chosen.map(m => ({ m, items: review(m.text, null).map(i => i.firm ? { ...i, label: 'confirmed', side: i.firm } : i) }));
const w = score(words);
out += `\n## Word check only (no AI)\n\nCounts a phrase as Confirmed when it passes the word check, as if the user then pressed Confirm on it.\n\n${table(w.t)}\nFailures:\n${w.failures.map(f => '- ' + f).join('\n') || '- none'}\n`;

if (useAI) {
  const full = [], plain = { invented: 0, trapsConfirmed: 0, traps: 0 }, broken = [];
  for (const m of chosen) {
    console.log(`Message ${chosen.indexOf(m) + 1} of ${chosen.length}`);
    try {
      full.push({ m, items: review(m.text, (await patient(() => markPhrases(m.text))).items) });
      await wait(4500);
      const list = { type: 'array', items: { type: 'string' } };
      const { data } = await patient(() => callGemini('Turn this project request into a brief. List what is confirmed, what is unclear and what is missing. Do not assume.', m.text, { type: 'object', required: ['confirmed', 'unclear', 'missing'], properties: { confirmed: list, unclear: list, missing: list } }));
      plain.traps += m.open.length;
      for (const line of data.confirmed) if (!locate(m.text, line)) plain.invented++;
      for (const q of m.open) if (data.confirmed.some(l => l.toLowerCase().includes(q.toLowerCase()))) plain.trapsConfirmed++;
      await wait(4500);
    } catch (e) { broken.push(`#${chosen.indexOf(m) + 1 + (set === 'unseen' ? 20 : 0)} ${e.message}`); }
  }
  if (full.length) {
    const f = score(full);
    out += `\n## AI and word check together (${full.length} answered)\n\n${table(f.t)}\nFailures:\n${f.failures.map(x => '- ' + x).join('\n') || '- none'}\n`;
    out += `\n## Same AI, only told "do not assume"\n\n- Confirmed lines that are not the client's exact words: ${plain.invented} (some may be fair rewording; read them before drawing conclusions)\n- Open phrases inside a confirmed line: ${plain.trapsConfirmed} of ${plain.traps}\n`;
  }
  if (broken.length) out += `\nNo answer from the AI:\n${broken.map(b => '- ' + b).join('\n')}\n`;
} else out += '\n## AI and word check together\n\nNot run: no GEMINI_API_KEY was set.\n';

await writeFile(`results/${set}.md`, out);
console.log(out);
