// BriefReady page. State lives in one object; every action changes it and draws the page again.
import * as R from './rules.js';

const MAX = 12000;
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const SAMPLES = {
  bakery: ['Bakery website', 'Hi! We need a modern website for our bakery, ASAP. Home, menu and contact pages. People should be able to order cakes. Maybe a blog later. I’ll send the photos.'],
  short: ['One vague line', 'Build a modern website quickly'],
  logo: ['Gym logo', 'Need a logo for my gym by 20 January. Black and gold. Something bold.'],
};
const REPLIES = ['Just message us. Only those three pages, no blog. Friday 15 January. Done when it is live and orders reach my phone. I’ll write the text.', 'Separate pages. Budget ₹15,000. Use our logo’s colours. You set up the domain. I approve, two rounds. Care after launch: you decide.'];
const SOURCES = ['WhatsApp', 'email', 'phone', 'meeting'];

const fresh = () => ({ step: 'start', text: '', hidden: [], type: '', items: [], answers: {}, notes: {}, ticks: {}, view: 'review', all: false, reply: '', matches: null, error: '', errors: {}, drafts: {}, pick: {}, notice: '', busy: false });
let S = fresh(), aiReady = null, timer, clock = 1;
fetch('/api/review').then(r => r.json()).then(d => { aiReady = !!d.ai; }).catch(() => { aiReady = false; }).then(() => { if (S.step === 'preview') draw(); });

function say(t) { clearTimeout(timer); $('#live').textContent = t; timer = setTimeout(() => { $('#live').textContent = ''; }, 3500); }
const now = () => R.standing(S);

// ---------- Pages ----------
function draw(focus) {
  const id = document.activeElement?.id;
  $('#restart').hidden = S.step === 'start';
  app.innerHTML = { start: startPage, preview: previewPage, work: workPage }[S.step]();
  const target = focus ? $(focus) : id ? document.getElementById(id) : null;
  target?.focus({ preventScroll: !focus });
  if (focus) window.scrollTo(0, 0);
}

// The five steps of the whole job. Steps 3 to 5 are also the tabs of the review.
const STEPS = ['Paste the message', 'Hide private words', 'See what is clear', 'Ask the client', 'Get the brief'];
const path = n => `<ol class="path" aria-label="Steps">${STEPS.map((t, i) => `<li class="${i + 1 < n ? 'done' : ''}" ${i + 1 === n ? 'aria-current="step"' : ''}><b>${i + 1}</b><span>${t}</span></li>`).join('')}</ol>`;

const startPage = () => `${path(1)}<div class="start">
  <h1>Find what your client never told you, before you quote.</h1>
  <p class="lead">Paste what your client wrote. BriefReady shows what is clear, what is not, and what to ask.</p>
  <div class="stack">
    <label for="text"><b>Your client’s message</b></label>
    <textarea id="text" maxlength="${MAX}" placeholder="Paste the chat message or email here" aria-describedby="count">${esc(S.text)}</textarea>
    <p id="count" class="grey small">${S.text.length} of ${MAX} characters</p>
    ${S.error ? `<p class="error" role="alert">${esc(S.error)}</p>` : ''}
    <div class="row"><button class="main big" data-do="preview">Continue</button>${S.junk ? '<button class="big" data-do="anyway">Review it anyway</button>' : ''}</div>
    <div class="try"><p><b>First time here? Try an example.</b></p><div class="row">${Object.entries(SAMPLES).map(([k, [n]]) => `<button data-do="sample" data-k="${k}">${n}</button>`).join('')}</div></div>
  </div>
  <div class="demo"><h2>What you will get</h2><p class="small grey">From one short message:</p>
    <blockquote>We need a <q class="c">website for our bakery</q>, <q class="u">ASAP</q>.</blockquote>
    <dl><div><dt><b class="tag lc">Confirmed</b></dt><dd>A website for the bakery. Your client clearly said it.</dd></div>
    <div><dt><b class="tag lu">Unclear</b></dt><dd>“ASAP” is not a date. <b>Ask:</b> What date do you need it live?</dd></div>
    <div><dt><b class="tag lm">Missing</b></dt><dd>Nobody mentioned money. <b>Ask:</b> Do you have a fixed budget?</dd></div></dl></div>
</div>`;

const privates = () => R.findPrivate(S.text);
const masked = () => R.mask(S.text, [...privates(), ...S.hidden]);

function previewPage() {
  const found = privates(), bad = found.filter(R.mustRemove), all = [...found, ...S.hidden];
  const words = [...S.text.matchAll(/\s+|\S+/g)].map(m => /\s/.test(m[0]) ? esc(m[0]) : `<span data-do="hide" data-a="${m.index}" data-b="${m.index + m[0].length}" class="${all.some(h => h.start < m.index + m[0].length && h.end > m.index) ? 'hid' : ''}">${esc(m[0])}</span>`).join('');
  return `${path(2)}<h1 class="sr">Check before the review</h1><div class="stack"><h2 id="h" tabindex="-1">Is anything here private?</h2>
  <p>Click a word to hide it from the AI, such as a name or an address. Click it again to show it. Phone numbers, emails and links are already hidden. Automatic hiding can miss things, so please read it once.</p>
  <div class="words" tabindex="0" role="region" aria-label="The message as the AI would see it">${words}</div>
  <div class="row"><label for="hideword">Hide a word or phrase:</label><input type="text" id="hideword" style="width:240px"><button class="sm" data-do="hideword">Hide</button>${S.hidden.length ? '<button class="plain" data-do="unhide">Show the words I hid</button>' : ''}</div>
  ${S.error ? `<p class="error" role="alert">${esc(S.error)}</p>` : ''}
  ${bad.length ? `<div class="error" role="alert"><p><b>This looks like a password, key or card number.</b> It must be removed before the message can be reviewed.</p><button class="sm" data-do="remove">Remove it from the message</button></div>` : ''}
  <div class="row"><button class="main big" data-do="ai" ${bad.length || S.busy || !aiReady ? 'disabled' : ''}>${S.busy ? 'Reading the message…' : 'Review with AI'}</button>
  <button class="big" data-do="basic" ${bad.length || S.busy ? 'disabled' : ''}>Basic review, send nothing</button><button class="plain" data-do="back">Edit the message</button></div>
  ${S.busy ? '<p><b>This can take up to half a minute.</b> Please keep this page open.</p>' : ''}<p class="grey small">${aiReady === false ? 'AI review is not available on this site right now. The basic review works fully in your browser. ' : ''}“Review with AI” sends the text above to Google’s Gemini. On its free tier, Google may use the text to improve its products and people may read it, so use sample or non-confidential text.</p></div>`;
}

function workPage() {
  const st = now(), web = S.type === 'website';
  const ask = forClient(st).length, tabs = [['review', '3', STEPS[2]], ['questions', '4', ask ? `${STEPS[3]} (${ask > 5 ? '5 first' : ask})` : STEPS[3]], ['brief', '5', STEPS[4]], ...(web ? [['sites', '', 'Why it matters']] : [])];
  const state = st.ready ? 'Ready to build' : st.large && st.settled === st.decisions.length ? 'Every question answered. Expert check needed' : st.core ? (web ? 'Core settled' : 'General points settled') : 'Not ready yet';
  const cells = [...st.decisions].sort((a, b) => b.core - a.core).map((d, i, l) => `<i class="${d.core ? 'core' : ''} ${d.done ? 'on' : ''} ${i && l[i - 1].core && !d.core ? 'gap' : ''}" title="${esc(d.title)}: ${d.done ? 'settled' : 'open'}"></i>`).join('');
  const yes = S.items.filter(i => needsYes(st, i)).length, chip = (n, k, t) => n ? `<button class="chip ${k}" data-do="group" data-k="${k}">${n} ${t}</button>` : '';
  return `<h1 class="sr">Review of the client’s message</h1><nav class="tabs" aria-label="Parts of the review">${tabs.map(([k, n, t]) => `<button id="tab-${k}" data-do="view" data-k="${k}" ${S.view === k ? 'aria-current="page"' : ''}>${n ? `<b>${n}</b>` : ''}<span>${t}</span></button>`).join('')}</nav>
  <div class="state ${st.ready ? 'ready' : ''}"><div><strong>${state}</strong>
    <span class="cells" role="img" aria-label="${st.settled} of ${st.decisions.length} decisions settled">${cells}</span><span>${st.settled} of ${st.decisions.length} decisions settled</span></div>
    <div class="chips">${chip(st.conflicts.length, 'gx', `possible conflict${st.conflicts.length === 1 ? '' : 's'}`)}${chip(st.counts.confirmed, 'gc', 'confirmed') || '<span class="chip gc">0 confirmed</span>'}${chip(yes, 'gy', yes === 1 ? 'needs your yes' : 'need your yes')}${chip(st.counts.requested, 'gw', 'requested')}${chip(st.counts.unclear - st.counts.requested - yes, 'gu', 'unclear')}${chip(st.counts.missing, 'gm', 'missing')}</div></div>
  ${S.notice ? `<p class="note" style="margin-top:14px">${esc(S.notice)}</p>` : ''}
  ${guide(st, ask)}
  <div class="work ${S.view === 'review' ? '' : 'later'}"><section class="msg box" aria-label="Original message"><h2 class="h3">Original message</h2><blockquote id="message" tabindex="0" aria-label="The client’s words">${highlight(st)}</blockquote>
    <p class="small"><b>Click a coloured phrase to see what it means.</b></p><ul class="key small"><li><q class="c">Solid line</q> confirmed</li>${S.items.some(isWanted) ? '<li><q class="w">Dotted line</q> requested, details open</li>' : ''}<li><q class="u">Wavy line</q> unclear</li></ul>
    <label class="small" style="display:block;margin-top:12px">Project type <select id="type" data-change="type"><option value="website" ${web ? 'selected' : ''}>Website or web app</option><option value="other" ${web ? '' : 'selected'}>Something else</option></select></label>
    ${web ? '' : '<p class="small grey" style="margin-top:8px">Projects other than websites and web apps get a basic review: labels, quotes and five general questions. There are no drawings and no Ready mark.</p>'}</section>
  <div><div class="stack">${{ review: reviewView, questions: questionsView, sites: sitesView, brief: briefView }[S.view](st)}</div></div></div>`;
}

// One sentence that says what to do now, and one button that does it.
function guide(st, ask) {
  const yes = S.items.filter(i => needsYes(st, i)).length, go = (k, t) => `<button class="main" data-do="view" data-k="${k}">${t}</button>`;
  const [text, button] = st.ready && S.view !== 'brief' ? ['Everything is agreed. Your brief is finished.', go('brief', 'Open the brief')]
    : S.view === 'review' ? [yes ? `Read each point. Press <b>Confirm</b> if your client clearly meant it. Then ask about the rest.` : ask ? 'Read what is clear and what is not. Then ask your client about the open points.' : 'Nothing is left to ask. Open the brief.', ask ? go('questions', 'Next: ask the client') : go('brief', 'Next: open the brief')]
    : S.view === 'questions' ? [ask ? 'Copy the questions and send them to your client. When the answers come, write them here.' : yes ? 'No question is left. Some clear points still need your own yes.' : 'No question is left. Open the brief.', ask || !yes ? go('brief', 'Next: see the brief') : go('review', 'Go to those points')]
    : S.view === 'sites' ? ['These open points are why two good builders can deliver two different jobs. Ask, and the difference goes away.', ask ? go('questions', 'Ask the client') : go('brief', 'Open the brief')]
    : st.ready ? ['Your brief is finished. Copy it, or save it as a PDF, and start the work.', ''] : [`This is a draft. ${st.decisions.length - st.settled} of ${st.decisions.length} decisions are still open.`, ask ? go('questions', 'Answer the open questions') : go('review', 'Confirm the clear points')];
  return `<div class="guide"><p><b>What to do now</b><span>${text}</span></p>${button}</div>`;
}

function highlight(st) {
  let out = '', at = 0;
  for (const i of S.items) { out += esc(S.text.slice(at, i.start)) + `<mark id="m-${i.id}" class="${look(i)}">${esc(i.quote)}</mark>`; at = i.end; }
  return out + esc(S.text.slice(at));
}

const allDecisions = () => R.decisionsFor(S.type, S.items, S.text);
const title = t => allDecisions().find(d => d.id === t)?.title || { deliverable: 'What is being made', other: 'Other point', ...Object.fromEntries(R.TEMPLATES.website.map(d => [d.id, d.title])) }[t] || t;
const isWanted = i => i.label !== 'confirmed' && i.wanted && !i.clash;      // asked for, but its details are open
// The words are clear, but only the code or nobody said yes yet. The user's own yes settles it.
const needsYes = (st, i) => i.label !== 'confirmed' && !!i.firm && !i.clash && !st.isAnswered(i);
const look = i => i.label === 'confirmed' ? 'c' : isWanted(i) ? 'w' : 'u';
const forClient = st => st.questions.filter(q => !q.own);
const side = i => R.standsAs(i);
const year = (topic, text) => topic === 'deadline' && R.readAs(text) ? `. Read as ${R.readAs(text)}` : '';   // shows the year that was understood

// The question without the "You said ..." in front, for places where the client's words already stand beside it.
const shortQ = q => q.conflict ? q.conflict.q : q.q.replace(/^You said “[^]*?(?:”|this|these)\. /, '') || q.q;
const askLine = q => q ? `<p class="ask"><span><b>Ask:</b> ${esc(shortQ(q))}</span><button class="sm" data-do="goto" data-k="${q.key}" aria-label="Answer: ${esc(shortQ(q))}">Answer</button></p>` : '';

function reviewView(st) {
  const question = i => st.questions.find(q => !q.own && q.items.includes(i));
  const row = (i, asks) => `<div class="item" id="r-${i.id}"><div><button class="quote" data-do="show" data-k="${i.id}" aria-label="Show in message: ${esc(i.quote)}"><q class="${look(i)}">${esc(i.quote)}</q></button>
    <p class="small grey">${i.label === 'confirmed' ? side(i) + '. ' : ''}${title(i.topic)}${i.label === 'confirmed' ? year(i.topic, i.quote) : st.isAnswered(i) ? '. Answered by the client' : isWanted(i) ? '' : '. ' + esc(R.why(i))}${st.conflicts.some(c => c.title === i.conflict) ? '. <b>Part of a possible conflict</b>' : ''}</p>${asks && !st.isAnswered(i) && !st.conflicts.some(c => question(i)?.key === c.key) ? askLine(question(i)) : ''}</div>
    ${i.label === 'confirmed' ? `<button class="sm" id="b-${i.id}" data-do="lower" data-k="${i.id}">Not sure</button>` : needsYes(st, i) ? `<button class="sm main" id="b-${i.id}" data-do="confirm" data-k="${i.id}">Confirm ${i.firm === 'out' ? 'as not included' : ''}</button>` : ''}</div>`;
  const group = (k, tagText, css, says, list, asks) => !list.length ? '' : `<details class="group" id="g-${k}" ${k === 'gc' && list.length > 12 ? '' : 'open'}><summary><b class="tag ${css}">${tagText}</b> <span>${says}</span> <span class="grey">(${list.length})</span></summary>${list.map(i => row(i, asks)).join('')}${k === 'gy' && list.length > 3 ? `<p class="all"><button data-do="confirmall">I read all ${list.length}. My client clearly meant them. Confirm all</button></p>` : ''}</details>`;
  const sure = S.items.filter(i => i.label === 'confirmed'), yes = S.items.filter(i => needsYes(st, i)), wanted = S.items.filter(isWanted), open = S.items.filter(i => i.label !== 'confirmed' && !yes.includes(i) && !isWanted(i));
  const asked = R.clientAsks(S.text), missing = st.decisions.filter(d => d.missing);
  return `<h2 id="h" tabindex="-1">What your client’s message settles</h2>
  ${st.conflicts.length ? `<div class="box stack conflicts" id="g-gx"><h3>Possible conflicts to settle with the client</h3><p class="small">These requests pull against each other. A good design can solve some of them. Others cannot hold in full. They are found by words, so please check each one. Nothing is dropped, and the client decides.</p>${st.conflicts.map(c => `<div class="item"><div><b class="tag lx">Possible conflict</b> <b>${esc(c.title)}</b><p>${c.quotes.map(q => `<q class="q">${esc(q)}</q>`).join(' <span class="grey">and</span> ')}</p><p class="small grey">${esc(c.why)}</p>${askLine(st.questions.find(q => q.key === c.key))}</div></div>`).join('')}</div>` : ''}
  <div class="cols"><div>${S.items.length ? group('gc', 'Confirmed', 'lc', 'Your client clearly said this.', sure) + group('gy', 'Needs your yes', 'ly', 'The words are clear. Did your client mean it?', yes) + group('gw', 'Requested', 'lw', 'Your client wants this. A detail is open.', wanted, true) + group('gu', 'Unclear', 'lu', 'This can mean different things.', open, true) : '<p>No clear phrases were found. Use the questions to start the conversation.</p>'}</div>
  <div><section id="g-gm"><h3><b class="tag lm">Missing</b> Nobody mentioned this.</h3>${missing.map(d => `<div class="item"><div><b>${missingName(d)}</b>${askLine(st.questions.find(q => !q.own && q.d.id === d.id && !q.conflict))}</div></div>`).join('') || '<p class="grey">Nothing is missing.</p>'}</section>${st.large ? `<p class="small grey" style="margin-top:8px">Does not apply to a system like this: ${R.NOT_FOR_LARGE.toLowerCase()}.</p>` : ''}${asked.length ? `<h3 style="margin-top:22px">Your client asks you</h3><p class="small grey">Answer these in your quote. They are not a deadline or a budget.</p><ul class="asks">${asked.map(a => `<li><q class="q">${esc(a.quote)}</q></li>`).join('')}</ul>` : ''}</div></div>
  <details class="box" ${S.errors.pick || S.pick.text ? 'open' : ''}><summary><b>Did it miss something?</b></summary><div class="stack" style="margin-top:12px"><p class="small">Select words in the original message, or type them exactly as the client wrote them.</p>
  <div class="row"><input type="text" id="pick" aria-label="The client’s exact words" value="${esc(S.pick.text)}" style="flex:1 1 240px;width:auto"><select id="picktopic" aria-label="What it is about">${allDecisions().map(d => `<option value="${d.id}" ${S.pick.topic === d.id ? 'selected' : ''}>${d.title}</option>`).join('')}</select><button data-do="pick">Check these words</button></div>
  ${S.errors.pick ? `<p class="error" role="alert">${esc(S.errors.pick)}</p>` : ''}</div></details>`;
}
const missingName = d => d.partial && d.id === 'page_list' ? 'Other pages: are these all of them?' : d.partial && d.id === 'content' ? 'Who writes the text' : d.title;

const HINT = { deadline: '15 February', budget: '₹15,000', page_list: 'home, menu and contact', approval: 'I approve, two rounds of changes' };
// Testers said that eleven questions at once feel like homework, so they go out as two messages: five now, the rest after the reply.
const FIRST = 5, count = n => n === 1 ? 'one question' : `these ${n} questions`;
function questionText(later) {
  const list = forClient(now()), l = later ? list.slice(FIRST) : list.slice(0, FIRST);
  return `${later ? `Thank you! Now ${l.length === 1 ? 'one last question' : `the last ${l.length} questions`}, smaller than before:` : `Hi! Before I start, could you help me with ${count(l.length)}?`}\n\n${l.map((q, i) => `${i + 1}. ${S.answers[q.key]?.text ? `${q.d.title}: ${S.answers[q.key].none ? 'I suggest we leave it out of this job' : 'I suggest: ' + S.answers[q.key].text}. Is that OK?` : q.q}`).join('\n')}\n\nIf none of these fits, tell me in your own words.`;
}
const sendRow = later => `<button class="main ${later ? '' : 'big'}" data-do="copyq" data-k="${later ? 'later' : ''}">${later ? 'Copy the second message' : `Copy ${forClient(now()).length > FIRST ? 'these five questions' : 'these questions'}`}</button><a class="button ${later ? 'less' : ''}" href="https://wa.me/?text=${encodeURIComponent(questionText(later))}" target="_blank" rel="noopener noreferrer">Open in WhatsApp</a>`;

function questionsView(st) {
  const list = forClient(st), own = st.questions.length - list.length, first = list.slice(0, FIRST), rest = list.slice(FIRST), card = (q, n) => {
    const a = S.answers[q.key], open = d => allDecisions().find(x => x.id === d)?.title.toLowerCase();
    const affects = q.d.changes.filter(c => st.decisions.some(d => d.id === c && !d.done));
    const clean = q.items.filter(i => i.firm);
    if (a?.kind === 'builder') return `<div class="question" id="q-${q.key}"><h3 tabindex="-1">${n}. ${esc(q.d.title)}: ${a.none ? 'you suggest leaving this out' : 'the client left this to you'}</h3><p class="small grey">${a.none ? 'It counts once the client agrees that this job does not need it.' : '“You decide” is permission, not a decision. Write your choice, then get the client’s OK.'}</p>
      <div class="row"><input type="text" id="c-${q.key}" data-draft="${q.key}" aria-label="Your choice" value="${esc(S.drafts[q.key] ?? a.text)}" placeholder="For example: no care after launch"><button data-do="choice" data-k="${q.key}">${a.text ? 'Change my choice' : 'Save my choice'}</button>
      ${a.text ? `<button class="main" data-do="agreed" data-k="${q.key}">The client said OK</button>` : ''}<button class="plain" data-do="clear" data-k="${q.key}">Undo</button></div>${a.text ? '<p class="small" style="margin-top:8px"><b class="tag lu">Waiting for the client’s OK</b></p>' : ''}${err(q.key)}</div>`;
    return `<div class="question" id="q-${q.key}">${q.conflict ? '<b class="tag lx">Possible conflict</b>' : ''}<h3 tabindex="-1">${n}. ${esc(q.q)}</h3>
      ${clean.length ? `<div class="row"><span class="small">The message already says this. Did the client clearly mean it?</span>${clean.map(i => `<button class="sm" data-do="confirm" data-k="${i.id}">Confirm “${esc(i.quote)}”</button>`).join('')}</div>` : ''}
      ${q.a && (q.pick.length || !HINT[q.key]) ? `${n === 1 ? '<p class="small says">Click what your client said, or type it:</p>' : ''}<div class="row">${[q.a, q.b].map(v => q.pick.includes(v) ? `<button class="opt" data-do="option" data-k="${q.key}" data-v="${esc(v)}">${esc(v)}</button>` : `<button class="half" data-do="half" data-k="${q.key}" data-v="${esc(v)}">${esc(v)}…</button>`).join('')}</div>` : ''}
      <div class="row write"><input type="text" id="a-${q.key}" data-draft="${q.key}" aria-label="What the client said" value="${esc(S.drafts[q.key])}" placeholder="${HINT[q.key] ? `For example: ${HINT[q.key]}` : q.a ? 'Or type the answer' : 'Type the answer'}"><button data-do="answer" data-k="${q.key}">Save<span class="wide"> answer</span></button></div>${err(q.key)}
      <div class="row less"><button class="plain sm" data-do="decide" data-k="${q.key}">Client said “you decide”</button>${!['budget', 'approval', 'care'].includes(q.d.id) || S.type !== 'website' ? '' : `<button class="plain sm" data-do="none" data-k="${q.key}">Not needed for this job</button>`}
      <details class="small"><summary>Why ask this?</summary><p class="grey">${q.conflict ? esc(q.conflict.title) : q.d.title}${S.type === 'website' ? `. ${q.d.reason} Score ${q.score}: ${q.d.split} for how far apart the results are${affects.length ? `, plus ${Math.min(3, affects.length)} because it can change ${affects.map(open).join(', ')}` : ''}` : ''}</p></details></div></div>`;
  };
  const done = Object.entries(S.answers).filter(([, a]) => a.kind === 'client' || a.ok), pending = Object.values(S.answers).filter(a => a.kind === 'builder' && a.text && !a.ok).length;
  return `<h2 id="h" tabindex="-1">${list.length ? 'Ask the client' : own ? 'Nothing left to ask the client' : 'No questions left'}</h2>
  ${own ? `<div class="box row"><span>${own} clear ${own === 1 ? 'point needs' : 'points need'} your own Confirm, not a question to the client.</span><button class="sm" data-do="view" data-k="review">Go to Review</button></div>` : ''}${list.length ? `${rest.length ? `<p>These five change the work most, so send them first. ${rest.length === 1 ? 'One smaller question' : `The other ${rest.length}`} can wait until your client replies.</p>` : ''}<div class="row">${sendRow()}<label>Answers came by <select id="source" data-change="source">${SOURCES.map(s => `<option ${s === S.source ? 'selected' : ''}>${s}</option>`).join('')}</select></label>${pending > 1 ? `<button data-do="agreedall">The client said OK to all ${pending} suggestions</button>` : ''}</div>
  <details class="box" ${S.reply || S.matches ? 'open' : ''}><summary><b>Got one long reply? Paste the client’s whole reply</b></summary><div class="stack" style="margin-top:12px"><textarea id="reply" rows="4" aria-label="The client’s reply" maxlength="${MAX}">${esc(S.reply)}</textarea>
    <div class="row"><button data-do="match">Match to questions</button>${S.text === SAMPLES.bakery[1] ? '<button class="sm" data-do="samplereply">Use a sample reply</button>' : ''}</div>${err('reply')}${S.matches ? matchList(st) : ''}</div></details>
  ${first.map((q, i) => card(q, i + 1)).join('')}${rest.length ? `<section class="second stack" aria-label="Second message"><h3>After the reply: ${rest.length === 1 ? 'one smaller question' : `${rest.length} smaller questions`}</h3><p class="small">Send these as a second message, so your client does not get ${list.length} questions at once.</p>
  <div class="row"><button data-do="all">${S.all ? 'Hide them' : `Show the other ${rest.length}`}</button>${S.all ? sendRow(true) : ''}</div></section>${S.all ? rest.map((q, i) => card(q, i + 1 + FIRST)).join('') : ''}` : ''}` : own ? '' : '<p>Every open point has an answer. Go to the brief to check and copy it.</p>'}
  <details class="box"><summary><b>All ${st.decisions.length} decisions</b></summary><table style="margin-top:10px"><tr><th>Decision</th><th>Status</th></tr>${st.decisions.map(d => `<tr><td>${d.title}</td><td>${d.done ? `<b>${d.status}</b>` : d.status}</td></tr>`).join('')}</table></details>
  ${done.length ? `<h3>Answers so far</h3>${done.map(([k, a]) => `<div class="item" style="grid-template-columns:150px 1fr auto"><b>${title(k.split(':')[0])}</b><div>${conflictOf(k) ? `<span class="small">${esc(conflictOf(k).title)}: </span>` : ''}<q class="q">${esc(a.text)}</q><p class="small grey">${esc(sourceOf(a))}</p></div><button class="sm" data-do="clear" data-k="${k}">Change</button></div>`).join('')}` : ''}`;
}
const conflictOf = k => R.conflicts(S.text).find(c => c.key === k);
const err = k => S.errors[k] ? `<p class="error" role="alert" style="margin-top:8px">${esc(S.errors[k])}</p>` : '';
const sourceOf = a => a.kind === 'builder' ? `${a.none ? 'Not needed' : 'Builder’s choice'}, agreed by the client, by ${a.source}` : `Client, by ${a.source}`;
const matchList = st => `<p>Check each match before saving.</p>${S.matches.map((m, i) => `<div class="item" style="grid-template-columns:1fr auto"><div><q class="q">${esc(m.quote)}</q>${m.problem ? `<p class="small" style="color:#8A3D00">${esc(m.problem)}</p>` : ''}</div><select aria-label="Answers which question" data-change="match" data-i="${i}" id="match-${i}"><option value="">Do not use</option>${st.questions.map(q => `<option value="${q.key}" ${q.key === m.key ? 'selected' : ''}>${esc(q.conflict ? 'Possible conflict: ' + q.conflict.title : q.key.includes(':') ? q.d.title + ': ' + (q.items[0]?.quote || '').slice(0, 24) : q.d.title)}</option>`).join('')}</select></div>`).join('')}<button class="main" data-do="savematches">Save these answers</button>`;

// ---------- Two builders ----------
const PAIRS = { order: ['Message us', ['Cart', 'Payment', 'Order list']], booking: ['Contact to book', ['Calendar', 'Booking list']], payment: ['Payment link', ['Payment', 'Order list']], login: ['Staff log in', ['Sign up', 'My account']], signin: ['', []],  dashboard: ['', ['Admin']], donations: ['Bank details', ['Donate', 'Receipt']] };

function twoSites(st) {
  const answer = k => { const a = S.answers[k]; return a && (a.kind === 'client' || a.ok) ? R.clean(a.text) : ''; };
  const listed = answer('page_list'), fromAnswer = listed ? R.findPhrases(S.answers.page_list.text).filter(p => p.topic === 'page_list').flatMap(p => R.splitList(S.answers.page_list.text.slice(p.start, p.end))) : [];
  const names = (st.names.length ? st.names : fromAnswer.filter(n => !/\d|only|page/i.test(n))).map(n => n[0].toUpperCase() + n.slice(1));
  const a = names.length ? [...names] : ['Home'], b = names.length ? [...names] : ['Home', 'About', 'Contact'];
  if (listed && !names.length) { b.length = 0; b.push(...a); }
  if (listed && names.length) for (const n of R.pagesIn(listed)) if (!names.some(x => R.clean(x) === n)) { const t = n[0].toUpperCase() + n.slice(1); a.push(t); b.push(t); }
  // An app is used through screens, so "Services" and "About" would be odd guesses.
  if (!names.length && !listed && R.isApp(S.items)) {
    const first = S.items.some(i => i.name === 'overview' && i.side !== 'out') ? 'Dashboard' : 'Home';
    a.splice(0, a.length, first); b.splice(0, b.length, first, 'Reports', 'Settings');
  }
  const buttonA = [], buttonB = [], own = [];
  const topics = new Set(S.items.filter(i => i.topic === 'features' && i.side !== 'out').map(i => i.name));
  for (const t of topics) {
    if (t === 'blog' && S.items.some(i => i.name === 'blog' && i.label === 'unclear')) { if (!listed) b.push('Blog'); else if (/\bblog\b/.test(listed) && !/\bno blog|without/.test(listed)) { a.push('Blog'); b.push('Blog'); } continue; }
    if (t === 'login' && S.items.some(i => i.name === t && R.forUsers(i.quote))) {        // users log in; the open point is sharing
      a.push('Sign up', 'My account'); b.push('Sign up', 'My account');
      const k = answer('features:login'); if (!k) b.push('Shared account'); else if (/share|several|family|together/.test(k)) { a.push('Shared account'); b.push('Shared account'); }
      continue;
    }
    const pair = PAIRS[t]; if (!pair) continue;
    const said = answer('features:' + t), item = S.items.find(i => i.name === t);
    const known = said || (item.label === 'confirmed' ? R.clean(item.quote) : '');
    const web = /cart|checkout|on the website|website itself|online|own account|every visitor|pick a time|all text/.test(known), hand = /message|whatsapp|chat|call|phone|contact|link|staff|account shown|cash|nothing/.test(known);
    if (known && web === hand) { own.push(S.answers['features:' + t]?.text || item.quote); continue; }
    if (!known || hand) buttonA.push(pair[0]); if (known && hand) buttonB.push(pair[0]);
    if (!known || web) b.push(...pair[1]); if (known && web) a.push(...pair[1]);
  }
  const s = answer('structure') || S.items.filter(i => i.topic === 'structure' && i.label === 'confirmed').map(i => R.clean(i.quote)).join(' ');
  return { a: [...new Set(a)], b: [...new Set(b)], buttonA: buttonA.filter(Boolean), buttonB: buttonB.filter(Boolean), own, one: /\bone\b|single|sections/.test(s) };
}

function drawSite(pages, buttons, one, extra) {
  const W = 100, H = 122, ink = '#1D3FA8', hold = pages.findIndex(p => /menu|product|service|shop/i.test(p)), at = hold < 0 ? 0 : hold;
  const bar = (x, y, w, o = .7) => `<rect x="${x}" y="${y}" width="${w}" height="3" fill="${ink}" opacity="${o}"/>`, box = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ink}" opacity=".22"/>`;
  const inside = p => /home/i.test(p) ? box(8, 22, 84, 36) + bar(8, 66, 70) + bar(8, 74, 80) + bar(8, 82, 54)
    : /menu|product|service|gallery|shop|course|room/i.test(p) ? [0, 1, 2].map(i => [0, 1].map(j => box(8 + i * 29, 22 + j * 32, 24, 18) + bar(8 + i * 29, 44 + j * 32, 18)).join('')).join('')
    : /contact|location/i.test(p) ? bar(8, 26, 60) + bar(8, 35, 74) + box(8, 46, 84, 46)
    : /payment|sign up|donate|account|admin/i.test(p) ? [24, 44, 64].map(y => `<rect x="8" y="${y}" width="84" height="13" fill="none" stroke="${ink}"/>`).join('') + box(8, 88, 84, 14)
    : /cart|list|blog|calendar|receipt/i.test(p) ? [24, 44, 64, 84].map(y => box(8, y, 14, 13) + bar(28, y + 5, 60)).join('') : [26, 36, 46, 56, 66].map((y, i) => bar(8, y, 80 - i * 7)).join('');
  const button = (i, y) => i === at ? buttons.slice(0, 2).map((b, k) => `<rect x="8" y="${y - k * 18}" width="84" height="16" rx="2" fill="${ink}"/><text x="50" y="${y + 11.5 - k * 18}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">${esc(b)}</text>`).join('') : '';
  const cut = p => esc(p.length > 14 ? p.slice(0, 13) + '…' : p);
  if (one) { const h = 20 + pages.length * 104; return `<svg viewBox="-2 -2 440 ${h + 4}" role="img" aria-label="One page with sections: ${esc(pages.join(', '))}"><rect width="${W}" height="${h}" fill="#fff" stroke="${ink}" stroke-width="1.5"/>${pages.map((p, i) => `<g transform="translate(0,${i * 104})">${inside(p)}${button(i, 100)}<text x="${W + 14}" y="66" font-size="14" fill="${ink}">${cut(p)} section</text></g>`).join('')}</svg>`; }
  const rows = Math.ceil(pages.length / 4);
  return `<svg viewBox="-2 -2 440 ${rows * 154}" role="img" aria-label="${pages.length} pages: ${esc(pages.join(', '))}">${pages.map((p, i) => `<g transform="translate(${i % 4 * 110},${Math.floor(i / 4) * 154})"><rect width="${W}" height="${H}" fill="#fff" stroke="${ink}" stroke-width="${extra.includes(p) ? 3 : 1.4}"/><path d="M0 14H${W}" stroke="${ink}"/><circle cx="7" cy="7" r="2" fill="${ink}"/><circle cx="14" cy="7" r="2" fill="${ink}"/>${inside(p)}${button(i, 102)}<text x="50" y="${H + 17}" text-anchor="middle" font-size="13" font-weight="${extra.includes(p) ? 700 : 500}" fill="${ink}">${cut(p)}</text></g>`).join('')}</svg>`;
}

function sitesView(st) {
  const t = twoSites(st), open = st.decisions.filter(d => !d.done), count = p => t.one ? '1 page' : `${p.length} ${R.isApp(S.items) ? 'screen' : 'page'}${p.length === 1 ? '' : 's'}`;
  return `<h2 id="h" tabindex="-1">${st.ready ? 'Both builders would now deliver the same job' : 'Two honest builders, one message'}</h2>
  <p>${st.ready ? 'Every decision has a written outcome that the client agreed to. The fonts may still differ, but not the work.' : 'These are guesses, not facts. Two imaginary builders fill the gaps in the message in different ways, and both still fit what the client said. Nothing here goes into the brief. Each answer removes a difference.'}</p>
  ${st.large ? '' : `<div class="sites"><div><h3>Builder A${st.ready ? '' : ' guesses'}: ${count(t.a)}</h3>${drawSite(t.a, t.buttonA, t.one, [])}</div><div class="eq" role="img" aria-label="${st.ready ? 'the same' : 'different'}">${st.ready ? '=' : '≠'}</div><div><h3>Builder B${st.ready ? '' : ' guesses'}: ${count(t.b)}</h3>${drawSite(t.b, t.buttonB, t.one, t.b.filter(p => !t.a.includes(p)))}</div></div>`}
  ${t.own.length ? `<p class="note">Cannot be drawn, so here are the client’s own words: ${t.own.map(o => `<q class="q">${esc(o)}</q>`).join(', ')}</p>` : ''}
  ${open.length ? `<h3>What could still differ</h3><div class="scroll" tabindex="0" role="region" aria-label="What could still differ"><table><tr><th>Decision</th><th>Builder A might guess</th><th>Builder B might guess</th><th class="num">Score</th></tr>${forClient(st).filter(q => !q.refusal).map(q => `<tr><td><b>${q.conflict ? esc(q.conflict.title) : q.d.title}</b>${q.conflict ? '' : q.d.id === 'features' && q.items[0] ? `<br><q class="q small">${esc(q.items[0].quote)}</q>` : ''}</td><td>${esc(q.a || q.d.a)}</td><td>${esc(q.b || q.d.b)}</td><td class="num">${q.score}</td></tr>`).join('')}</table></div>
  <details><summary>How the score works</summary><p class="small" style="margin-top:8px">Points for how far apart the two results are (1 to 3), plus one for each open decision it could change, up to 3. Every link counts the same, because there is no evidence yet for weighting them. The numbers were set by hand as a rule of thumb. They are not a proven measure.</p><ul class="small">${st.decisions.map(d => `<li><b>${d.title}:</b> ${d.reason}</li>`).join('')}</ul></details><button data-do="view" data-k="questions">Go to the questions</button>` : ''}`;
}

// ---------- Brief ----------
function briefRows(st) {
  const asks = R.clientAsks(S.text), rows = [], line = i => ({ kind: i.edited !== undefined ? 'edited' : 'sure', id: i.id, text: i.edited ?? i.quote, as: side(i) + year(i.topic, i.quote) });
  const mineOf = d => S.items.filter(i => d ? i.topic === d.id || (d.id === 'features' && !allDecisions().some(x => x.id === i.topic) && i.topic !== 'deliverable') : i.topic === 'deliverable');
  const lines = items => items.filter(i => i.label === 'confirmed' || i.edited !== undefined).map(line);
  rows.push({ id: 'project', title: 'Project', lines: [...lines(mineOf(null)), ...mineOf(null).filter(i => i.label !== 'confirmed' && i.edited === undefined).map(i => ({ kind: 'open', quotes: [i.quote] }))] });
  for (const d of st.decisions) {
    const out = lines(mineOf(d));
    for (const [k, a] of Object.entries(S.answers)) if (k.split(':')[0] === d.id && (a.kind === 'client' || a.ok)) out.push({ kind: 'answer', text: a.text, as: (t => t === 'Included' ? '' : t + '. ')(a.none || a.kind === 'builder' ? 'Included' : R.standsAs({ topic: d.id, quote: a.text, side: 'in' })) + (year(d.id, a.text) ? year(d.id, a.text).slice(2) + '. ' : ''), about: S.items.filter(i => k.startsWith('features:') && (i.name === k.split(':')[1] || i.id === k.split(':')[1]) && i.label !== 'confirmed').map(i => i.quote)[0], conflict: conflictOf(k), source: sourceOf(a) });
    for (const q of st.questions.filter(q => q.d.id === d.id && !q.conflict)) out.push({ kind: 'open', ask: q.q, wanted: q.items.length > 0 && q.items.every(isWanted), quotes: q.items.filter(i => i.edited === undefined).map(i => i.quote), wait: S.answers[q.key]?.text });
    const estimate = { deadline: ['Development time', 'No deadline was given. The client wants your estimate of the time.'], budget: ['Cost', 'No budget was given. The client wants your estimate of the cost.'] }[d.id];
    if (estimate && !d.done && asks.some(a => a.about === estimate[0])) { const o = out.find(l => l.kind === 'open' && !l.quotes.length); if (o) o.hint = estimate[1]; }
    rows.push({ id: d.id, title: d.title, lines: out });
  }
  const fights = st.questions.filter(q => q.conflict);
  if (fights.length) rows.splice(2, 0, { id: 'conflicts', title: 'Possible conflicts to settle', lines: fights.map(q => ({ kind: 'open', ask: q.q, quotes: q.conflict.quotes, hint: `${q.conflict.title}. ${q.conflict.why} ${q.conflict.q}`, wait: S.answers[q.key]?.text })) });
  if (asks.length) rows.push({ id: 'proposal', title: 'Proposal information requested', lines: asks.map(a => ({ kind: 'ask', text: a.quote, about: a.about })) });
  rows.forEach(r => (S.notes[r.id] || []).forEach((text, n) => r.lines.push({ kind: 'note', text, n })));
  return rows;
}

function briefView(st) {
  const show = (r, l) => l.kind === 'ask' ? `<div class="line"><q class="q">${esc(l.text)}</q><div class="row small grey">${l.about === 'Other' ? '' : l.about + '. '}You answer this in your quote</div></div>` : l.kind === 'open' ? `<div class="line">${l.wanted ? '' : '<b class="tag lm">To be confirmed</b> '}${l.quotes.map(x => `<q class="${l.wanted ? 'w' : 'u'}">${esc(x)}</q>`).join(l.wanted ? ', ' : ' ')}${l.wanted ? `<div class="row small"><b class="tag lw">Requested</b><span class="grey">Details open: ${esc(l.ask)}</span></div>` : ''}${l.hint ? `<p class="small grey">${esc(l.hint)}</p>` : ''}${l.wait ? ` <span class="small">Your choice, waiting for OK: ${esc(l.wait)}</span>` : ''}</div>`
    : l.kind === 'answer' ? `<div class="line">${l.conflict ? l.conflict.quotes.map(q => `<q class="q">${esc(q)}</q>`).join(' and ') + ': ' : l.about ? `<q class="q">${esc(l.about)}</q>: ` : ''}<q class="c">${esc(l.text)}</q><div class="row small"><b class="tag lc">Confirmed</b><span class="grey">${esc(l.as + l.source)}</span></div></div>`
    : `<div class="line"><textarea rows="1" id="e-${l.id || r.id + l.n}" data-edit="${l.id || ''}" data-note="${r.id}" data-n="${l.n ?? ''}" aria-label="${esc(r.title)} line">${esc(l.text)}</textarea><div class="row small">${l.kind === 'sure' ? `<b class="tag lc">Confirmed</b><span class="grey">${esc(l.as)}. The client’s words</span>` : `<b class="tag ln">Builder’s note</b><span class="grey">Not said by the client</span>${l.kind === 'edited' ? `<button class="sm" data-do="restore" data-k="${l.id}">Put the client’s words back</button>` : `<button class="sm" data-do="dropnote" data-k="${r.id}" data-n="${l.n}">Delete note</button>`}`}</div></div>`;
  const list = checklist(st);
  return `<h2 id="h" tabindex="-1">Brief: ${st.ready ? 'ready to build from' : 'draft'}</h2>
  <div class="row"><button class="main big" data-do="copyb">Copy the brief</button><button class="big" data-do="print">Print or save as PDF</button></div>
  <p class="grey">Edit any line. If you change the client’s words, the line becomes a builder’s note and the point opens again.</p>
  <div class="brief"><div>${briefRows(st).map(r => `<div class="brow"><div><b>${r.title}</b><button class="plain small" data-do="addnote" data-k="${r.id}" id="n-${r.id}" aria-label="Add a note to ${esc(r.title)}">Add a note</button></div><div>${r.lines.map(l => show(r, l)).join('') || '<p class="grey">Nothing stated.</p>'}</div></div>`).join('')}</div>
  <div class="box"><h3>Deliverables checklist</h3><ul class="check">${list.sure.map(x => `<li><label><input type="checkbox" id="t-${esc(x)}" data-tick="${esc(x)}" ${S.ticks[x] ? 'checked' : ''}><span>${esc(x)}</span></label></li>`).join('') || '<li class="grey">Nothing is confirmed yet.</li>'}</ul>
  ${list.theirs.length ? `<h3 style="margin-top:14px">From the client, not built</h3><ul class="check">${list.theirs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  ${list.detail.length ? `<h3 style="margin-top:14px">Requested, details to clarify</h3><ul class="check">${list.detail.map(x => `<li class="wait">${esc(x)}</li>`).join('')}</ul>` : ''}
  ${list.wait.length ? `<h3 style="margin-top:14px">Not decided yet</h3><ul class="check">${list.wait.map(x => `<li class="wait">${esc(x)}</li>`).join('')}</ul>` : ''}</div></div>`;
}

const fromClient = i => /^Client/.test(R.standsAs(i));             // not work for the builder
const low = t => !t || /^Google/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
function checklist(st) {
  const sure = S.items.filter(i => i.label === 'confirmed' && i.side === 'in' && ['page_list', 'features', 'content', 'domain', 'deliverable'].includes(i.topic) && !fromClient(i))
    .flatMap(i => i.topic === 'page_list' && st.names.length ? (/\d|only|three|two|four|five|six/i.test(i.quote) ? [] : R.splitList(i.quote).map(n => n[0].toUpperCase() + n.slice(1) + ' page')) : [i.quote]);
  for (const [k, a] of Object.entries(S.answers)) if ((/^(features|content|domain|page_list|deliverables)/.test(k) || (k === 'care' && /\bedit page\b/.test(a.text))) && !fromClient({ topic: k, quote: a.text, side: 'in' }) && (a.kind === 'client' || a.ok) && !/^(no\b|none|client chose: no\b)/i.test(a.text)) {
    if (k === 'page_list' && st.names.length) continue;            // the named pages are already listed
    const about = k.startsWith('features:') && S.items.find(i => i.label !== 'confirmed' && (i.name === k.split(':')[1] || i.id === k.split(':')[1]));
    const fight = conflictOf(k);
    sure.push((k === 'care' ? 'After launch: ' : fight ? fight.title + ': ' : about ? about.quote + ': ' : '') + a.text);
  }
  const wanted = S.items.filter(i => isWanted(i) && !st.isAnswered(i)), style = wanted.filter(i => i.topic === 'look');
  for (const i of wanted) if (i.topic !== 'look') sure.push(i.quote + ' (details open)');
  if (style.length) sure.push(`Look: ${style.map(i => i.quote).join(', ')} (details open)`);
  const theirs = [...S.items.filter(i => i.label === 'confirmed' && fromClient(i)).map(i => i.quote), ...Object.entries(S.answers).filter(([k, a]) => a.kind === 'client' && fromClient({ topic: k, quote: a.text, side: 'in' })).map(([, a]) => a.text)];
  return { sure: [...new Set(sure)], theirs: [...new Set(theirs)], detail: st.questions.filter(q => q.items.length && q.items.every(isWanted)).map(q => `${q.d.id === 'look' ? 'Look' : q.items[0].quote}: ${q.a ? `${low(q.a)}, or ${low(q.b)}?` : shortQ(q)}`),
    wait: st.questions.filter(q => !(q.items.length && q.items.every(isWanted))).map(q => q.conflict ? `Possible conflict: ${q.conflict.title}` : q.items[0] && q.d.id === 'features' ? `${q.d.title}: ${q.items[0].quote}` : q.d.partial ? '' : missingName(st.decisions.find(d => d.id === q.d.id))) .filter(Boolean) };
}

function briefText(st) {
  const out = [`PROJECT BRIEF (${st.ready ? 'ready' : st.core && S.type === 'website' ? 'core settled, not ready' : 'draft'})`, ''];
  for (const r of briefRows(st)) {
    out.push(r.title.toUpperCase());
    for (const l of r.lines.filter(l => l.kind === 'open' || l.text.trim())) out.push(l.kind === 'ask' ? `- “${l.text}” [${l.about === 'Other' ? '' : l.about + '. '}For your quote]` : l.kind === 'open' ? l.wanted ? `- ${l.quotes.map(x => `“${x}”`).join(', ')} [Requested. Details open: ${l.ask}]${l.wait ? ` (builder suggests: ${l.wait})` : ''}` : `- To be confirmed${l.hint ? '. ' + l.hint : ''}${l.quotes.length ? ': ' + l.quotes.map(x => `“${x}”`).join(', ') : ''}${l.wait ? ` (builder suggests: ${l.wait})` : ''}` : l.kind === 'answer' ? `- ${l.conflict ? l.conflict.quotes.map(q => `“${q}”`).join(' and ') + ': ' : l.about ? `“${l.about}”: ` : ''}“${l.text}” [${l.as}${l.source}]` : l.kind === 'sure' ? `- “${l.text}” [Confirmed. ${l.as}]` : `- ${l.text} [Builder’s note, not said by the client]`);
    if (!r.lines.some(l => l.kind === 'open' || l.text.trim())) out.push('- Nothing stated');
    out.push('');
  }
  const list = checklist(st);
  return out.concat('CHECKLIST', ...list.sure.map(x => `[${S.ticks[x] ? 'x' : ' '}] ${x}`), ...list.theirs.map(x => `[-] ${x} (from the client)`), ...list.detail.map(x => `[?] ${x} (requested, detail to clarify)`), ...list.wait.map(x => `[?] ${x} (not decided yet)`)).join('\n');
}

async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); say(done); } catch {
    const t = Object.assign(document.createElement('textarea'), { value: text }); document.body.append(t); t.select();
    say(document.execCommand('copy') ? done : 'Copying is blocked here. Select the text and copy it yourself.'); t.remove();
  }
}

// ---------- Actions ----------
function begin(ai, notice, sent) {
  S.items = R.review(S.text, ai, sent);
  Object.assign(S, { step: 'work', view: 'review', notice, busy: false, error: '', source: SOURCES[0], type: S.type || R.detectType(S.text) || 'website' });
  draw('#h'); say('The review is ready');
}
function flash(where, focus) {
  const el = $(where); if (!el) return;
  if (el.tagName === 'DETAILS') el.open = true; el.closest('details')?.setAttribute('open', '');
  document.querySelectorAll('.hot').forEach(m => m.classList.remove('hot')); el.classList.add('hot');
  (focus ? el.querySelector(focus) : el.querySelector('summary'))?.focus({ preventScroll: true }); el.scrollIntoView({ block: 'start' });
}
const item = k => S.items.find(i => i.id === k);
const decision = k => k.split(':')[0];
function save(k, text, kind = 'client') {
  S.answers[k] = { kind, text, source: S.source, ok: false, at: ++clock }; delete S.drafts[k]; delete S.errors[k];
}
const progress = before => { const st = now(); say(st.ready ? 'Ready: every decision is settled' : st.core && !before.core ? 'Core settled' : 'Saved'); };

const actions = {
  sample(e) { S = { ...fresh(), text: SAMPLES[e.k][1] }; draw('#text'); say('Example added. Now press Continue'); },
  preview() {
    S.error = ''; S.junk = false;
    if (!S.text.trim()) S.error = 'Paste the client’s message first, or try one of the examples.';
    else if (!R.detectType(S.text) && !R.findPhrases(S.text).length) { S.error = 'This does not look like a project request. Paste the message where the client says what they want made.'; S.junk = true; }
    if (S.error) return draw('#text');
    S.step = 'preview'; draw('#h');
  },
  anyway() { S.error = ''; S.junk = false; S.step = 'preview'; draw('#h'); },
  back() { S.step = 'start'; S.error = ''; S.hidden = []; draw('#text'); },
  hide(e) { const a = +e.a, b = +e.b, on = S.hidden.findIndex(h => h.start < b && h.end > a); if (on >= 0) S.hidden.splice(on, 1); else S.hidden.push({ start: a, end: b }); const y = $('.words').scrollTop; draw(); $('.words').scrollTop = y; },
  hideword() { const w = $('#hideword').value.trim(); const at = w && R.locate(S.text, w); S.error = at ? '' : 'Those words are not in the message.'; if (at) S.hidden.push(at); draw('#hideword'); },
  unhide() { S.hidden = []; draw(); },
  remove() { for (const p of privates().filter(R.mustRemove).reverse()) S.text = S.text.slice(0, p.start) + '[removed]' + S.text.slice(p.end); S.hidden = []; draw('#h'); },
  basic() { begin(null, 'This is a basic review. Only the word check has read the message, so nothing is Confirmed until you agree with it.'); },
  async ai() {
    if (S.busy) return; S.busy = true; draw(); say('Reading the message');
    const sent = masked(), mine = S;
    try {
      const r = await fetch('/api/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sent }), signal: AbortSignal.timeout(45000) });
      const d = await r.json(); if (!r.ok) throw r.status;
      if (S === mine) begin(d.items, '', sent);
    } catch (e) { if (S === mine) begin(null, (e === 429 ? 'Too many AI reviews in one minute, so this is a basic review. Wait a minute to use the AI again.' : 'The AI did not answer, so this is a basic review.') + ' Only the word check has read the message, and nothing is Confirmed until you agree with it.'); }
  },
  view(e) { S.view = e.k; draw('#h'); },
  // From a point on the review to its question, and from a count or a phrase to the point.
  goto(e) { S.view = 'questions'; S.all = S.all || forClient(now()).findIndex(q => q.key === e.k) > 4; draw(); flash('#q-' + CSS.escape(e.k), 'h3'); },
  group(e) { if (S.view !== 'review') { S.view = 'review'; draw(); } flash('#g-' + e.k); },
  confirmall() { const st = now(); for (const i of S.items) if (needsYes(st, i)) Object.assign(i, { label: 'confirmed', side: i.firm, edited: undefined, at: 0 }); draw('#h'); say('Confirmed'); },
  show(e) { document.querySelectorAll('mark.hot').forEach(m => m.classList.remove('hot')); const m = $('#m-' + e.k); m.classList.add('hot'); m.scrollIntoView({ block: 'nearest' }); },
  confirm(e) { const i = item(e.k); Object.assign(i, { label: 'confirmed', side: i.firm, edited: undefined, at: 0 }); draw(); say('Confirmed'); },
  lower(e) { const i = item(e.k); Object.assign(i, { label: 'unclear', firm: i.side, side: undefined, reason: 'lowered', at: ++clock }); draw(); say('Marked as unclear'); },
  pick() {
    const text = $('#pick').value, topic = $('#picktopic').value; S.pick = { text, topic }; S.errors.pick = '';
    const at = R.locate(S.text, text);
    if (!at) S.errors.pick = 'Those exact words are not in the message, so they cannot be used.';
    else if (S.items.some(i => i.start < at.end && at.start < i.end)) S.errors.pick = 'Part of that is already in the list.';
    else {
      const m = R.meaning(S.text, at, topic), i = { ...at, topic, id: 'p' + Date.now(), quote: S.text.slice(at.start, at.end), label: m.side ? 'confirmed' : 'unclear', side: m.side, reason: m.reason };
      S.items = [...S.items, i].sort((a, b) => a.start - b.start); S.pick = {}; say(m.side ? 'Added as Confirmed' : 'Added as Unclear: ' + R.why(i));
    }
    draw();
  },
  all() { S.all = !S.all; draw(); },
  copyq(e) { copy(questionText(!!e.k), 'Copied. Now paste it in a message to your client'); },
  option(e) { const before = now(); save(e.k, 'Client chose: ' + e.v); draw('#h'); progress(before); },
  answer(e) {
    const text = $('#a-' + CSS.escape(e.k)).value.trim(), problem = R.checkAnswer(decision(e.k), text, now().names), before = now();
    S.drafts[e.k] = text;
    if (problem) { S.errors[e.k] = problem; return draw('#a-' + CSS.escape(e.k)); }
    if (R.isDelegated(text)) save(e.k, '', 'builder'); else save(e.k, text);
    draw(); progress(before);
  },
  // "More pages" settles nothing by itself, so the page asks for the missing part.
  half(e) { const id = '#a-' + CSS.escape(e.k); S.errors[e.k] = R.checkAnswer(decision(e.k), e.v, now().names) || 'Type what your client said about this.'; draw(id); },
  decide(e) { save(e.k, '', 'builder'); draw('#c-' + CSS.escape(e.k)); },
  none(e) { save(e.k, 'Not needed for this job', 'builder'); S.answers[e.k].none = true; draw(); say('Saved. Now ask the client to agree'); },
  agreedall() { const before = now(); for (const a of Object.values(S.answers)) if (a.kind === 'builder' && a.text && !a.ok) Object.assign(a, { ok: true, source: S.source }); draw('#h'); progress(before); },
  choice(e) { const t = $('#c-' + CSS.escape(e.k)).value.trim(); if (t.length < 2) S.errors[e.k] = 'Write what you will do.'; else { save(e.k, t, 'builder'); say('Saved. Now ask the client to agree'); } draw(); },
  agreed(e) { const before = now(); Object.assign(S.answers[e.k], { ok: true, source: S.source }); draw('#h'); progress(before); },
  clear(e) { delete S.answers[e.k]; delete S.drafts[e.k]; delete S.errors[e.k]; draw('#h'); },
  samplereply() { S.reply = REPLIES[now().core ? 1 : 0]; S.matches = null; S.errors.reply = ''; draw(); },
  match() {
    S.reply = $('#reply').value; S.errors.reply = S.reply.trim() ? '' : 'Paste the client’s reply first.';
    S.matches = S.reply.trim() ? R.readReply(S.reply, now().questions).map(m => ({ ...m, problem: m.key ? R.checkAnswer(decision(m.key), m.quote, now().names) : 'Not matched. Choose a question, or leave it out.' })) : null; draw();
  },
  savematches() {
    const before = now(), by = {}; let saved = 0;
    for (const m of S.matches) if (m.key && !m.problem) (by[m.key] ||= []).push(m.quote);
    for (const [k, l] of Object.entries(by)) { const t = l.join('. '); R.isDelegated(t) ? save(k, '', 'builder') : save(k, t); saved++; }
    const left = S.matches.filter(m => m.problem || !m.key);
    S.matches = left.length ? left : null; S.reply = [...new Set(left.map(m => m.quote))].join('. '); S.errors.reply = saved ? '' : 'None of these can be saved yet. See the notes beside each one.';
    draw('#h'); if (saved) progress(before);
  },
  restore(e) { const i = item(e.k); Object.assign(i, { label: 'confirmed', side: i.firm, edited: undefined, at: 0 }); draw(); say('The client’s words are back'); },
  addnote(e) { (S.notes[e.k] ||= []).push(''); draw(`#e-${e.k}${S.notes[e.k].length - 1}`); },
  dropnote(e) { S.notes[e.k].splice(+e.n, 1); draw(); },
  copyb() { copy(briefText(now()), 'Brief copied'); },
  print() { window.print(); },
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'), m = e.target.closest('#message mark');
  if (b && !b.disabled) actions[b.dataset.do](b.dataset);
  else if (m && !getSelection().toString()) { if (S.view !== 'review') { S.view = 'review'; draw(); } flash('#r-' + m.id.slice(2)); $('#' + m.id).classList.add('hot'); }
});
$('#restart').addEventListener('click', () => { if (confirm('Start again? This clears the message, answers and notes.')) { S = fresh(); draw('#text'); } });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'text') { S.text = t.value; $('#count').textContent = `${t.value.length} of ${MAX} characters${t.value.length >= MAX ? '. Anything longer was cut off, so check the end' : ''}`; }
  if (t.id === 'reply') S.reply = t.value;
  if (t.dataset.draft) S.drafts[t.dataset.draft] = t.value;
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.change === 'type') { S.type = t.value; S.answers = {}; S.errors = {}; if (S.view === 'sites') S.view = 'review'; draw(); }
  if (d.change === 'source') S.source = t.value;
  if (d.change === 'match') { const m = S.matches[+d.i]; m.key = t.value; m.problem = m.key ? R.checkAnswer(decision(m.key), m.quote, now().names) : 'Not used.'; draw(); }
  if (d.tick) S.ticks[d.tick] = t.checked;
  if (d.edit) {
    const i = item(d.edit);
    if (R.sameWords(t.value, i.quote)) { if (i.edited !== undefined) actions.restore({ k: i.id }); }
    else if (i.edited !== undefined) i.edited = t.value;
    else { Object.assign(i, { edited: t.value, label: 'unclear', firm: i.side, side: undefined, reason: 'edited', at: ++clock }); draw(); say('Changed to a builder’s note'); }
  } else if (d.note) S.notes[d.note][+d.n] = t.value;
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  if (e.target.id === 'hideword') actions.hideword(); else if (e.target.id === 'pick') actions.pick();
  else if (e.target.id.startsWith('a-')) actions.answer({ k: e.target.dataset.draft }); else if (e.target.id.startsWith('c-')) actions.choice({ k: e.target.dataset.draft });
});
document.addEventListener('mouseup', () => {                      // selecting words in the message fills the box
  const s = getSelection(), t = s.toString().trim();
  if (t && S.view === 'review' && $('#pick') && $('#message')?.contains(s.anchorNode)) $('#pick').value = t;
});
draw();
