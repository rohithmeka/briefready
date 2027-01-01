// BriefReady rules. Plain code, no AI. Used by the page, the tests and the evaluation script.
// The AI may only suggest phrases. Everything that decides a label is in this file.

// ---------- 1. Text helpers (every change keeps the length, so positions stay correct) ----------
export const clean = t => t
  .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-')
  .replace(/[\u00a0\t\r]/g, ' ').replace(/[A-Z]/g, c => c.toLowerCase());

const trim = (t, a, b) => {
  while (a < b && /[\s,;:.!?"'()\-*•]/.test(t[a])) a++;
  while (b > a && /[\s,;:.!?"'(\-]/.test(t[b - 1])) b--;
  return { start: a, end: b };
};

export function sentences(text) {
  const t = clean(text).replace(/\b(rs|approx|mr|mrs|dr|no)\.(?= ?\d| [a-z])/g, m => m.slice(0, -1) + ' ');
  return [...t.matchAll(/[^.!?\n]+(?:[.!?](?=[^\s.!?])[^.!?\n]*)*[.!?]*/g)]
    .map(m => ({ start: m.index, end: m.index + m[0].length })).filter(s => /[^\s.!?]/.test(t.slice(s.start, s.end)));
}

// Finds the exact phrase in the message. No match means the phrase is thrown away.
export function locate(text, quote) {
  const flat = s => clean(s).replace(/\n/g, ' ');
  const q = flat(quote || '').replace(/^[\s"'.,;:]+|[\s"'.,;:!]+$/g, '');
  if (q.length < 2) return null;
  const at = flat(text).search(new RegExp('(?<![\\p{L}\\d])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\d])', 'u'));
  return at < 0 ? null : { start: at, end: at + q.length };
}

// ---------- 2. Private details ----------
const luhn = d => [...d].reverse().reduce((s, c, i) => s + (i % 2 ? (c * 2 > 9 ? c * 2 - 9 : c * 2) : +c), 0) % 10 === 0;

export function findPrivate(text) {
  const out = [];
  const add = (re, kind) => { for (const m of text.matchAll(re)) if (!out.some(o => m.index < o.end && m.index + m[0].length > o.start)) out.push({ start: m.index, end: m.index + m[0].length, kind }); };
  for (const m of text.matchAll(/\b\d(?:[ -]?\d){12,18}\b/g)) if (luhn(m[0].replace(/\D/g, ''))) out.push({ start: m.index, end: m.index + m[0].length, kind: 'card' });
  add(/\b(?:password|passcode|pwd|pin|otp|cvv)\b\s*(?:is|=|:|-)\s*\S+/gi, 'secret');
  add(/\b(?:sk-|ghp_|AIza|AKIA|xox[bp]-)[\w-]{10,}/g, 'secret');
  add(/\b(?=\w*\d)(?=\w*[a-z])(?=\w*[A-Z])\w{24,}\b/g, 'secret');
  add(/[\w.+-]+@[\w-]+\.[\w.]+\w/g, 'email');
  add(/\b(?:https?:\/\/|www\.)\S+/gi, 'link');
  add(/(?<![\d₹$])\+?\d(?:[ -]?\d){9,12}(?!\d)/g, 'phone');
  return out.sort((a, b) => a.start - b.start);
}
export const mustRemove = p => p.kind === 'card' || p.kind === 'secret';
export function mask(text, spans) {
  const a = text.split('');
  for (const s of spans) for (let i = s.start; i < s.end; i++) if (!/\s/.test(a[i])) a[i] = '•';
  return a.join('');
}

// ---------- 3. Warning words ----------
const TOGETHER = /\b(if|unless|except|prefer\w*|provided|assuming|permitting|as long as|depend(?:s|ing)|agar)\b|\bno\b.*\bwithout\b|(?:n't|\bnot|\bnever)\b.*\b(exclude|avoid|skip|without|remove|drop|not|never)\b/;
const HEDGE = /\b(maybe|perhaps|might|possibly|probably|later|someday|eventually|ideally|hopefully|not sure|unsure|don't know|no idea|i think|i guess|thinking (?:of|about)|considering|optional|nice to have|some kind of|something like|or so|shayad|baad me(?:in)?|soch rahe|ho sake|dekhte)\b|\bcould\b(?! (?:you|u|someone|anyone)\b)|\bmay (?:be|want|need|add|also|have)\b/;
const EARLIER = /\b(?:as|like|same|jaisa|jaise)\b.*\b(?:discussed|said|told|talked|mentioned|before|last time|earlier|bola|baat)\b|\bthe usual\b/;
const CORRECTION = /\b(actually|scratch that|on second thought|instead|correction|ignore that|sorry,|wait,|nahi nahi)/;
const REFUSAL = /\b(?:do not|don't|dont|does not|doesn't|won't|will not) (?:want|need|require|include|add)\b(?! (?:just|only|to (?:miss|lose|skip|leave|forget|remove)))|\bno (?!problem|worries|idea|rush|hurry|doubt|later|longer|one\b)\w+|\bwithout\b|\bnot (?:needed|required|necessary|included)\b|\b(?:nahi|nahin|nhi) (?:chahiye|chaiye|karna)\b|\bmat (?:karna|dalna|daalna)\b/;
const NEGATIVE = /n't\b|\b(?:dont|not|never|no|nahi|nahin|nhi|mat)\b/;
const CHOICE = /\bor\b|\d\s?(?:-|to)\s?\d+ (?:pages|weeks|days)|\/\s?or\b/;
// Wording that is not a plain yes: wishes, talk, the past, other people's sites, removal, "after" and "around".
const NOT_YES = /\bwould(?: be|n't| love to discuss)|\blet(?:'s| us| me) (?!know)|\b(?:discuss|talk|decide|deciding|think|thinking|thought|consider|wonder|doubt|hate|dislike|against|forget|hold off|leave|remove|scrap|drop|cancel|avoid|skip|stop|stopped|waste|hardly|barely|nobody|neither|nor|either|instead|rather|once|tbd|tbc|competitors?|used to|(?:on|in|to) (?:my|our|the|a) wish ?list|rejected|examples?|at some point|says|told|tha|we will see|we'll see|other business|like we|as much as|had|was|were|did|didn't|previous(?:ly)?|roughly|approx\w*|along the lines)\b|\btoo (?:expensive|early|late|costly|much|soon)\b|\b(?:last|old|other|another) (?:site|website|developer|time|year|one)\b|\bin (?:the )?future\b|\bphase (?:2|3|two|three)\b|\bnext (?:year|phase|time)\b|\bwhen (?!people|someone|customers|visitors|users|they|parents|students)|\brehne do\b|\bzaroorat\b|\bdekhenge\b|\babhi nah/;
const TAKE_BACK = /^\s*(?:that|this|it) was\b|^\s*(?:no|nahi|nahin|sorry|wait),|^\s*no wait\b|^\s*(?:leave|forget|cancel|scrap|remove|drop|skip) (?:it|that|this)\b|\brehne do\b/;
// Wording that plainly asks for something. It must stand directly before the phrase ("add a gallery"), or directly after it ("gallery chahiye").
const ASKS_BEFORE = /(?:\b(?:needs?|want|add|includ(?:e|es|ing)|build|create|make|design|develop|set ?up|put|show|display|requires?|looking for|would like|please|(?:should|must|to|will) have|fill(?: out| up)?|ke liye|use|follow|match|do|pages are|must|should|mujhe|ek)|'d like)$/;
const ASKS_AFTER = /^(?: (?:pages?|site|website|bhi))?,? (?:chahiye|chaiye|banao|bana do|banana hai|banani hai|banwana|daal|lagao|is a must|(?:is|are) (?:required|needed|necessary|a must)|should be (?:there|included)|please)\b/;
const SELF = /\b(?:i|we|he|she|they|(?:my|our) \w+)(?:'ll| will| can) (?:make|build|create|design|do|add|set up)\b/;
const VISITORS = /\b(?:people|customers|clients|visitors|users|parents|students|members|guests|donors|patients|everyone|anyone|they)\b/;
const DEADLINE_CUE = /\b(?:live|launch(?:ed)?|ready|finish(?:ed)?|deadline|due|done|deliver(?:ed)?|complete[d]?|need|needed|want|by|before|until|till|tak)\b/;
const METHOD = /\b(whatsapp|message|call(?:ing)?|phone|e-?mail|form|cart|checkout|upi|razorpay|stripe|paypal|gpay|payment link|link|calendar|otp|google|cash|instagram)\b/;
const DELEGATED = /\b(?:you|u|aap|builder) (?:can )?(?:decide|choose|pick)\b|\b(?:up to|upto) (?:you|u)\b|\byour (?:choice|call)\b|\bwhatever you (?:think|feel|like|want)\b|\bas you (?:like|wish)\b|\baap dekh lo\b/;

// "Done when I am happy" cannot be checked by two people.
const SUBJECTIVE = /\b(?:good|nice|great|happy|satisf\w+|perfect(?:ly)?|pleased|content with|comfortable|impressed|feels?|love|likes? (?:it|the)|khush|pasand|professional|modern|works? (?:well|fine|properly|correctly)|(?:everything|it|all|site|website|work) (?:is|are) (?:done|complete|completed|finished|ready|ok|okay|fine))\b/;
const subjective = q => SUBJECTIVE.test(q.replace(/^.*?\b(?:when|once)\b/, ''));
// The client is still talking, or does not mind. Nothing is settled.
const UNDECIDED = /\b(?:whatever|dunno|no clue|not yet|not (?:been )?decided|undecided|tbd|tbc|(?:still|is) pending|let me (?:ask|check|think|see|get)|(?:will|'ll) (?:tell|let|inform|update) you|get back to you|ask (?:my|him|her|them)|(?:we|i|you)(?:'ll| will| shall) (?:see|confirm|check|know)|discuss\w*|talk (?:about|it over|later|first|tomorrow)|let's talk|think(?:ing)?|consider\w*|decid(?:e|ing)|wonder\w*|need (?:some |more )?time|give me (?:some |a )?(?:time|day|week|moment)|(?:either|any|both|anything|all)(?: one| way| option| of them)? (?:(?:is|are) (?:also )?(?:fine|ok|okay|good)|works?|will do)|doesn't matter|no preference|open to (?:ideas|suggestions|anything|either)|at some point|dekhenge|dekhte|sochenge|sochna|soch ke|batata|bataunga|batayenge|pata nahi|baad me(?:in)?)\b/;

// Another date or amount that is not the deadline or the budget, such as a first draft or an advance.
const DRAFT = /\b(?:(?:first|initial|rough|sample) (?:draft|version|design|look|cut)|drafts?|mock-?ups?|wireframes?|prototype|demo|preview|beta|kick-?off|start(?:ing)?|begin|meeting|feedback|review)\b/;
// "Our event is on 20 February", "call me on 5 January". "Need it by the wedding" still counts as a deadline.
const EVENT = /\b(?:events?|functions?|weddings?|anniversary|birthday|festival|opening|inauguration|(?:we|shop|store|school|office|clinic|restaurant) opens?|closed|holidays?|exams?|sale|classes|admissions?|season)\b/, TALK = /\b(?:call|phone|ring|meet|visit|talk|free on|available)\b/;
const SUPPLY = /\b(?:i|we)(?:'ll| will| can)? (?:send|give(?! (?:you|u) (?:till|until|time|a deadline))|provide|share|supply|pay)\b/;
const PART = "(?:advance|deposit|up-?front|token|balance|instal+ments?|first payment|booking amount|(?:per|a|every|each) (?:month|year)|monthly|yearly|/ ?month|now|at the end|on delivery|on completion|after (?:launch|delivery|completion))";
function roleOf(text, span, topic) {
  const t = clean(text), c = clauseAt(text, span.start);
  if (topic === 'budget') {
    const after = t.slice(span.end, c.sentence.end).match(new RegExp(`^ ?(?:as |in |is |for |will be )?(?:an? |the )?(?:${PART})\\b`));
    const before = t.slice(c.sentence.start, span.start).match(new RegExp(`\\b(?:${PART}|(?:domain|hosting|maintenance|logo|photos?|old site|old website)(?: costs?| fees?| charges?)?)(?: payment| amount)?(?: is| of|:)? ?$`));
    return after ? { role: 'part', start: span.start, end: span.end + after[0].length } : before ? { role: 'part', start: c.sentence.start + before.index, end: span.end } : null;
  }
  if (topic !== 'deadline') return null;
  const gap = /\s(?:and|aur|then|&)\s/g, left = t.slice(c.part.start, span.start), cut = [...left.matchAll(gap)].pop(), right = t.slice(span.end, c.part.end), stop = right.search(gap);
  const from = c.part.start + (cut ? cut.index + cut[0].length : 0), words = t.slice(from, stop < 0 ? c.part.end : span.end + stop);
  if (/\b(?:live|launch\w*|final|go online)\b/.test(words)) return null;
  const near = span.start - from + 0, aside = TALK.test(words.slice(0, near)) || (EVENT.test(words) && !/\b(?:by|before|needs?|needed|ready|want|until|till|tak)\b/.test(words));
  const m = words.match(DRAFT);
  return aside ? { role: 'milestone', start: c.part.start + (cut ? cut.index + cut[0].length : 0), end: span.end } : m ? { role: 'milestone', start: Math.min(from + m.index, span.start), end: Math.max(from + m.index + m[0].length, span.end) } : SUPPLY.test(words) ? { role: 'milestone', start: span.start, end: span.end } : null;
}

const VAGUE = [
  ['deadline', /\b(?:asap|as soon as possible|urgent(?:ly)?|soon|quick(?:ly)?|(?<!(?:load|loads|loading|open|opens|run|runs|be|very) )fast(?!er)(?! (?:loading|website|site))|jaldi(?: se)?|early|no rush|no hurry|whenever|anytime|flexible (?:on|with|about) (?:the )?(?:time|timing|dates?|deadline))\b/g],
  ['budget', /\b(?:cheap|affordable|reasonable(?: price)?|low budget|tight budget|budget is (?:low|tight|flexible|limited|small|not (?:fixed|decided|final))|not too expensive)\b/g],
  ['look', /\blike (?!to\b|if\b|it\b|we\b|you\b)\w+ but \w+(?: \w+)?/g],
  ['look', /\b(?:something )?(?:modern|simple|nice|clean|cool|professional|premium|beautiful|attractive|fancy|minimal(?:ist)?|elegant|bold|unique|trendy|stylish|classy|user[- ]friendly|eye[- ]catching|basic|acc?hh?[aie]|badhiya|sundar)(?:(?:,| and| aur|, and) (?:modern|simple|nice|clean|cool|professional|premium|beautiful|attractive|fancy|minimal|elegant|bold|unique|trendy|stylish|classy|basic))*(?: (?:sa|si|look|design|feel)\b)?/g],
  ['features', /\b(?:etc|and so on|the usual stuff|some features|all the features|all features|everything a normal \w+ has)\b/g],
  ['page_list', /\b(?:a few|some|several|many|couple of) pages\b/g],
];
const isVague = s => VAGUE.some(([, re]) => { re.lastIndex = 0; return re.test(s); });

// ---------- 4. Phrase finders for the basic review ----------
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DAY = '(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?';
const NUM = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten)';
const FIRM_DATE = `(?:(?:by|before|on|until|till) )?(?:${DAY},? )?(?:\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MONTH}|${MONTH} \\d{1,2}(?:st|nd|rd|th)?)\\b(?:,? \\d{4})?(?: tak)?|(?:by |before |on )?\\b\\d{1,2}[/-]\\d{1,2}[/-]\\d{2,4}\\b`;
const SOFT_DATE = `(?:(?:launch|live|ready|by|before|on|next|this) )*\\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\\b|\\b(?:by )?(?:tomorrow|tonight|next week|this week(?:end)?|next month|this month)\\b|\\bkal tak\\b|(?:by |before )?(?:the )?end of (?:the |this |next )?(?:week|month|year|${MONTH})\\b|(?:(?:in|within|take|takes|about) )?\\b${NUM} (?:days?|weeks?|months?)\\b|\\b(?:in|by) ${MONTH}\\b|\\bbefore (?:diwali|christmas|pongal|holi|eid|new year|sankranti|the wedding|the event)\\b`;
const COLOUR = '(?:black|white|gold(?:en)?|silver|red|blue|navy|green|yellow|orange|pink|purple|maroon|brown|grey|gray|beige|cream|teal)';
const PAGE = '(?:home(?: ?page)?|about(?: us)?|contact(?: us)?|menu|services?|products?|gallery|portfolio|pricing|prices|faqs?|team|testimonials?|reviews|shop|blog|news|events?|courses?|classes|admissions?|projects?|careers?|locations?|booking|rooms?|work|donate|results|schedule|timetable|facilities|doctors|teachers)';
const NAME = '(?:about us|contact us|[a-z]+)';
const MATERIAL = '(?:photos?|pictures?|pics|images?|text|content|copy|wording|writing|articles|videos?)';
const MONEY = '(?:₹ ?|rs\\.? ?|inr ?|\\$ ?|usd ?)\\d[\\d,]*(?:\\.\\d+)?(?: ?(?:k|lakhs?|thousand)\\b)?|\\d[\\d,]*(?:\\.\\d+)? ?(?:k|lakhs?|thousand|rupees)\\b';

// Features. "wide" means the word has more than one normal way to build it.
export const FEATURES = [
  ['order', `(?<!in )\\b(?:place |take |accept )?(?:online )?order(?:s|ing)?\\b(?! tracking)(?: (?:cakes?|food|online|products?|items?|flowers|books|sweets|tiffins?|(?:on|via|through|by|from) (?:whatsapp|phone|message|call)))*|\\b(?:buy|purchase)\\b(?: (?:our|my|the|their|a|an))?(?: (?!and\\b|or\\b|from\\b|on\\b)[a-z]+)?`, true],
  ['booking', `\\b(?:book|reserve) (?:a|an|the|their|your) [a-z]+(?: online)?|^(?:book|reserve) [a-z]+$|(?<=\\b(?:to|should|can|could|will|people|customers|visitors|guests|users|they) )(?:book|reserve) [a-z]+|\\b(?:online )?book(?:ing)?s? (?:(?:a|an|the) )?(?:appointments?|tables?|rooms?|slots?|classes|class|tickets?|online|visits?|system|form|session)s?\\b(?: online)?|\\b(?:(?:(?:table|room|appointment|slot|class|ticket|online) )?bookings?|appointments?|reservations?)\\b`, true],
  ['payment', `\\b(?:secure )?(?:online |upi |card )?payments?(?: (?:system|gateway|link|option))?\\b|^(?:and )?pay$|(?<=\\band )pay\\b(?! (?:by|via|through|with|using|on|online|\\S*\\d))|\\bpay (?:online|(?:by|via|through|with|using) \\w+|on the (?:site|website))\\b`, true],
  ['login', `\\b(?:log ?in|sign ?up|sign ?in|user accounts?|members? area)\\b`, true],
  ['form', `\\b(?:contact|enquiry|inquiry|feedback|admission|registration|quote) form\\b`],
  ['chat', `\\bwhatsapp (?:button|chat|link|icon)\\b|\\blive chat\\b|\\bchatbot\\b`],
  ['map', `\\b(?:google )?maps?\\b`], ['calendar', `\\b(?:events? )?calendar\\b`], ['gallery', `\\b(?:photo |image )?gallery\\b`], ['search', `\\bsearch(?: bar| box)?\\b`],
  ['newsletter', `\\bnewsletter(?: sign-?up)?\\b`], ['reviews', `\\b(?:customer )?(?:reviews|testimonials)\\b`],
  ['dashboard', `\\b(?:admin (?:panel|dashboard)|dashboard)\\b`, true], ['cart', `\\b(?:shopping )?cart\\b`],
  ['tracking', `\\b(?:order|delivery) tracking\\b`], ['language', `\\b(?:hindi|telugu|tamil|english|kannada|marathi)(?: (?:and|&) \\w+)? (?:version|languages?)\\b|\\bin (?:both )?(?:hindi|telugu|tamil|english|kannada|marathi) (?:and|&) \\w+\\b`],
  ['mobile', `\\bworks? (?:well )?on (?:mobiles?|phones?)\\b|\\bmobile[- ]friendly\\b|\\bresponsive\\b`],
  ['social', `\\b(?:instagram|facebook|social media)(?: (?:links?|feed|icons?))\\b`], ['notifications', `\\b(?:notifications?|reminders?)\\b`],
  ['donations', `\\b(?:online )?donations?\\b`, true], ['pricelist', `\\bprice list\\b`], ['download', `\\bdownload(?:able)? \\w+\\b`], ['blog', `\\bblog\\b`],
  ['wishlist', `\\bwish ?list\\b`], ['coupons', `\\b(?:coupon|promo|discount)(?: codes?)?s?\\b`], ['filters', `\\b(?:\\w+ )?filters?\\b`], ['rsvp', `\\brsvp\\b`], ['countdown', `\\bcountdown(?: timer)?\\b`],
  ['calculator', `\\b(?:\\w+ )?calculator\\b`], ['faq', `\\bfaqs?\\b(?! page)`], ['multilingual', `\\b(?:multi-?(?:language|lingual)|bilingual)(?: support)?\\b`], ['hours', `\\b(?:opening|business|working) hours\\b`], ['address', `\\b(?:our |shop |office )address\\b`],
  ['seo', `\\bseo\\b`], ['analytics', `\\b(?:google )?analytics\\b`], ['cookies', `\\bcookie (?:banner|notice)\\b`], ['ssl', `\\b(?:ssl|https)\\b`], ['speed', `\\b(?:loads?|opens?) (?:very )?fast\\b|\\bfast loading\\b`], ['profiles', `\\b(?!our\\b|the\\b|with\\b|and\\b)\\w+ profiles\\b`], ['plans', `\\b(?:membership|pricing|subscription) plans?\\b`],
];
const PAGE_TOPICS = ['blog', 'gallery', 'reviews'];
const STOP = '(?!by\\b|before\\b|with\\b|and\\b|in\\b|on\\b|asap\\b|that\\b|which\\b|to\\b|where\\b|who\\b|please\\b|under\\b|so\\b|but\\b|for\\b|from\\b|at\\b|as\\b|soon\\b|like\\b|website\\b|chahiye\\b|banana\\b|banani\\b|is\\b|or\\b|if\\b|within\\b|without\\b|no\\b|launch\\w*\\b|it\\b|we\\b|i\\b|maybe\\b|urgent\\w*\\b|quickly\\b|jaldi\\b|using\\b)';

const FINDERS = [
  ['budget', `(?:(?:my |our |the )?budget(?: is| of|:)? )?(?:between |from )?(?:${MONEY}|\\d[\\d,]*) ?(?:and|to|-) ?(?:${MONEY})`],   // a range
  ['budget', `(?:(?:my |our |the |total |max(?:imum)? )?budget(?: is| of|:)? )?(?:(?:under|up to|upto|max(?:imum)?|within|around|about) )?(?:${MONEY})(?: max(?:imum)?)?|\\bbudget(?: is| of|:)? \\d[\\d,]*|\\bsend (?:me |us )?(?:a|your|the) quote\\b|\\blet (?:me|us) know the (?:cost|price)\\b|\\bhow much (?:will|does|would|do)\\b[^.!?\\n]*`],
  ['deadline', `(?:\\b(?:around|about|after) )?(?:${FIRM_DATE})`], ['deadline', SOFT_DATE],
  ['done', `\\b(?:(?:it is|it's|we are|we're|job is|call it) )?(?:done|finished|complete|accepted) (?:when|once)\\b[^.!?\\n]*`],
  ['content', `\\b(?:i|we|you|he|she|they|my \\w+|our \\w+)(?:'ll|'ve| will| can| should| have| already have| must)*(?: also)? ?(?:send|provide|give|share|supply|write|take|have|make|prepare)?\\b(?: (?!but\\b)[\\w']+){0,5}? ${MATERIAL}\\b(?:(?:,| and| &)(?: (?:send|provide|give|share|supply|write|take))?(?: the| all| my)? ${MATERIAL})*`],
  ['content', `\\bplease (?:arrange|take|write|provide|make|prepare)\\b(?: [\\w']+){0,3}? ${MATERIAL}\\b`],
  ['content', `\\b${MATERIAL}(?: (?:and|aur) ${MATERIAL})? (?:main|mai|hum|aap)\\b[^.!?\\n,]*`],
  ['content', `\\b${MATERIAL} (?:is|are) (?:already )?ready\\b`],
  ['approval', `[^.!?\\n]*\\b(?:approv\\w+|sign[- ]?off|revisions?|${NUM} rounds?|rounds of|(?:max(?:imum)?|up to|only|at most) ${NUM} changes)\\b[^.!?\\n]*`],
  ['care', `[^.!?\\n,]*\\b(?:maintenance|maintain|after launch|after it goes live|monthly updates|(?:updates|support) after)\\b[^.!?\\n]*`],
  ['domain', `(?:[^.!?\\n,]|,(?=\\d))*\\b(?:domain|hosting)\\b(?:[^.!?\\n,]|,(?=\\d))*`],
  ['look', `(?:(?:use|match|follow|in) )?(?:our |my |the )?(?:logo(?:'s)?|brand)(?:'s)? colou?rs?\\b|\\bfollow (?:our|my|the) (?:existing )?logo\\b|\\b${COLOUR}(?:(?:, | and | & |/| aur )${COLOUR})*\\b(?: (?:colou?rs?|theme))?|\\b(?:similar to|like|inspired by) (?:https?://\\S+|\\S+\\.(?:com|in|org)\\b)`],
  ['look', `\\b(?:dark|light) (?:mode|theme)\\b|\\banimations?\\b`],
  ['structure', `\\bseparate pages?\\b|\\b(?:one|single)[- ](?:long |scrolling )?page\\b|\\bsections (?:of|on) (?:one|a single) page\\b`],
  ['page_list', `(?<=\\bpages?(?: ?[:-]| are:?) ?)${NAME}(?:, ?(?:(?:and|&|aur) )?${NAME})*(?: (?:and|&|aur) ${NAME})?(?<=[,&] ?${NAME}|(?:and|aur) ${NAME})`],   // any names after "pages:", known or not
  ['page_list', `\\b${PAGE}(?:(?:, ?(?:and |& )?| and | & | aur |/)${PAGE})+\\b|\\b${PAGE}(?= page\\b)|\\b(?:only |just |exactly |sirf )?${NUM}[- ]pages?\\b|\\bonly (?:those|these)(?: \\w+)?(?: pages?)?|\\b[a-z]+(?:, [a-z]+)+,? (?:and|&|aur) [a-z]+(?= pages\\b)`],
  ...FEATURES.map(([name, re]) => ['features', re, name]),
  ['deliverable', `(?<!our )(?<!my )(?<!the )(?<!your )\\b(?:(?:e-?commerce|business|portfolio|wedding|company|school|personal|mobile|android|online) )?(?:web ?site|site|landing page|web ?app|app|logo|videos?|posters?|brochure|flyer|(?<!cookie )banner|branding|business cards?|online store)\\b(?: for (?:(?:our|my|the|a|an|his|her|their) )?${STOP}[a-z]+(?: ${STOP}[a-z]+){0,2})?`],
].map(([topic, re, name]) => ({ topic, name, re: new RegExp(re, 'g') }));

const WEBSITE = /\b(web ?sites?|web ?page|landing page|site|web ?app|online store|portfolio site)\b/;
const OTHER = /\b(app|logo|video|poster|brochure|flyer|banner|branding|business cards?|reel|illustration|software|game|bot|script)\b/;
export function detectType(text) {
  const t = clean(text);
  if (WEBSITE.test(t)) return 'website';
  if (OTHER.test(t)) return 'other';
  return new RegExp(`\\b${PAGE} page|\\d pages`).test(t) ? 'website' : '';
}

// ---------- 5. Clauses and the meaning check ----------
export function clauseAt(text, pos) {
  const t = clean(text);
  const all = sentences(text), i = all.findIndex(s => pos >= s.start && pos < s.end);
  const s = all[i] || { start: 0, end: text.length };
  const after = all[i + 1], next = after ? t.slice(after.start, after.end) : '';
  const body = t.slice(s.start, s.end);
  let a = s.start, b = s.end;
  if (!TOGETHER.test(body)) {
    for (const m of body.matchAll(/[,;]?\s+(?:but|however|lekin|magar)\s+|;\s*|,?\s+(?=(?:and |with )?(?:no|without)\s(?!problem|rush|hurry|idea))/g)) {
      const cut = s.start + m.index;
      if (cut + m[0].length <= pos) a = cut + m[0].length; else if (cut > s.start) { b = cut; break; }
    }
  }
  // The part between commas. In a long run-on message, "login not required" must not refuse everything before it.
  let from = a, to = b;
  for (const m of t.slice(a, b).matchAll(/,\s+/g)) { if (a + m.index < pos) from = a + m.index + m[0].length; else { to = a + m.index; break; } }
  return { ...trim(text, a, b), part: trim(text, from, to), partWords: t.slice(from, to), before: t.slice(a, from), sentence: trim(text, s.start, s.end), words: t.slice(a, b), full: body, next, both: after && trim(text, s.start, after.end) };
}

const reasons = {
  condition: 'Has a condition, exception or preference, so the whole sentence stays together',
  hedge: 'Not a firm yes', earlier: 'Points to something that is not in this message',
  question: 'Asked as a question', negative: 'Has a “not” that is not a plain refusal',
  correction: 'The next sentence may correct this', vague: 'Can mean different things to different people',
  choice: 'Names a choice, not a decision', mention: 'Mentioned. Is this what you are making?', plain: 'Mentioned, but not plainly asked for', pages: 'Separate pages, or sections of one page?', wide: 'There is more than one normal way to build this',
  subjective: 'Two people could disagree on whether this is met', year: 'That day has passed this year. Which year is meant?',
  range: 'A range, not one amount',
  date: 'No exact date', nodate: 'That date does not exist', past: 'That date has passed', dayfirst: 'Could be read day first or month first', clash: 'Clashes with another phrase', ai: 'The AI was not sure the client firmly wants this',
  single: 'Passed the word check. Needs a second yes', missed: 'The AI did not mark this. Needs a second yes', lowered: 'You marked this as not firm', edited: 'You reworded this in the brief, so it is a builder’s note now',
};
export const why = item => item.clash ? `Clashes with “${item.clash}”` : reasons[item.reason] || '';

// The words joined to a phrase, up to the next "and". "Booking and payments through Razorpay" says how to pay, not how to book.
const near = (part, q) => part.split(/\s+and\s+/).find(p => p.includes(q)) || part;

// Returns { side: 'in' | 'out' } when the wording is firm, or { reason } when it is not.
export function meaning(text, span, topic) {
  const c = clauseAt(text, span.start), q = clean(text.slice(span.start, span.end));
  if (TOGETHER.test(c.full)) return { reason: 'condition', whole: c.sentence };
  if (HEDGE.test(c.words)) return { reason: 'hedge', whole: c };
  if (EARLIER.test(c.words)) return { reason: 'earlier', whole: c };
  if (/\?/.test(c.full) && !/^\s*(?:hi|hello|hey)?[^a-z]*(?:please )?(?:can|could|would|will) (?:you|u|someone|anyone)\b/.test(c.full)) return { reason: 'question', whole: c };
  if (CORRECTION.test(c.next) || TAKE_BACK.test(c.next)) return { reason: 'correction', whole: c.both };
  if (CORRECTION.test(c.full) && !CORRECTION.test(c.full.slice(0, span.start - c.sentence.start + 1))) return { reason: 'correction', whole: c.sentence };
  if (REFUSAL.test(c.partWords)) return { side: 'out', whole: c.part };
  if (NEGATIVE.test(c.partWords.replace(/\bno (?:rush|hurry)\b/, ''))) return { reason: 'negative', whole: c.part };
  if (/n't\b|\bnot\b/.test(c.before) && !/\bnot (?:needed|required|necessary)\b/.test(c.before)) return { reason: 'negative', whole: c };
  const said = topic === 'done' ? c.words.replace(/\b(?:when|once)\b/, '') : c.words;
  if (/^\s*(?:do|does|should|is|are|shall) (?:we|i|it|there|you)\b/.test(c.full)) return { reason: 'question', whole: c };
  if (/\bbut (?!no |not (?!in\b|for\b)|without|customers|people|visitors|lekin)/.test(c.full.slice(Math.max(0, span.end - c.sentence.start))) && topic === 'features') return { reason: 'hedge', whole: c.sentence };
  if (/^-(?:free|less)\b/.test(clean(text.slice(span.end, span.end + 6)))) return { reason: 'negative' };
  if (NOT_YES.test(said) || /\b(?:against|hate|dislike|drop|scrap|skip|remove|forget|cancel|discuss|decide|leave) (?:it|that|this|them)\b/.test(c.full)) return { reason: 'hedge', whole: c };
  if (topic === 'done' && subjective(q)) return { reason: 'subjective' };
  if (isVague(q)) return { reason: 'vague' };
  if (CHOICE.test(q) || (topic === 'features' && CHOICE.test(c.words))) return { reason: 'choice' };
  if (topic === 'deadline') {
    const problem = dateProblem(q);
    if (problem) return { reason: problem };
    if (/\b(?:after|around|about|not before)\b/.test(c.partWords)) return { reason: 'date' };
  }
  if (topic === 'features' && FEATURES.some(([, re, wide]) => wide && new RegExp(re).test(q)) && !METHOD.test(near(c.partWords, q))) return { reason: 'wide' };
  if (!plainlyAsked(c, q, topic)) return { reason: 'plain' };
  if (topic === 'budget' && isRange(q)) return { reason: 'range' };
  if (topic === 'budget' && /\b(?:around|about)\b/.test(q)) return { reason: 'vague' };
  return { side: 'in' };
}

const isRange = q => (q.match(/\d[\d,.]*\d|\d/g) || []).length > 1 && /\d ?(?:k|lakhs?|thousand)? ?(?:and|to|-) ?\D{0,5}\d/.test(q);
const FULL_TOPICS = ['content', 'done', 'approval', 'care', 'domain'];
// A plain request, or a bare line such as "- contact form" or "Black and gold".
function plainlyAsked(c, q, topic) {
  if (FULL_TOPICS.includes(topic)) return true;            // these finders already need a full statement
  const line = c.partWords.includes(q) ? c.partWords : c.words;
  const rest = line.replace(q, ' ').replace(new RegExp(`\\b(?:${PAGE}|${NUM}|separate|only|just|sirf|teen|do)\\b`, 'g'), ' ').replace(/\b(?:a|an|the|and|&|aur|also|too|or|pages?|for|our|my|hi|hello|hey|sir|dear team|colou?rs?|theme|features?|page names?|style)\b/g, ' ').replace(/[^a-z0-9]/g, '');
  if (!rest) return true;
  if (topic === 'deadline') return DEADLINE_CUE.test(c.partWords);
  if (topic === 'budget') return /\b(?:budget|total|spend|pay|max(?:imum)?|under|up ?to|within|quote|cost|price)\b/.test(c.words);
  if (topic === 'deliverable' && c.words.trim().indexOf(q) === 0) return true;
  const at = c.words.indexOf(q);
  if (SELF.test(c.words)) return false;                            // "my son will make the gallery"
  if (ASKS_AFTER.test(c.words.slice(at + q.length))) return true;
  if (topic === 'features' && METHOD.test(c.partWords) && VISITORS.test(c.words.slice(0, at)) && /\b(?:order|book|pay|log|donat)/.test(q)) return true;
  // Take away small words and other listed items, then see whether a request word is left touching the phrase.
  let before = c.words.slice(0, at);
  if (topic === 'page_list' && /\bpages\s*:\s*$/.test(before)) return true;      // "three pages: Home, ..."
  for (const [, re] of FEATURES) before = before.replace(new RegExp(re, 'g'), ' ');
  const small = new RegExp(`(?:[\\s,:&*-]|\\b(?:a|an|the|our|my|some|also|us|it|in|be|and|aur|new|small|big|good|proper|clear|full|own|photo|online|modern|simple|nice|professional|basic|beautiful|only|just|sirf|teen|pages?|looking|separate|${NUM}|${PAGE}|${COLOUR})\\b)+$`);
  before = before.replace(small, '');
  if (/\bwith$/.test(before)) return /\b(?:needs?|want|build|create|make|design|develop|looking for|like|please)\b/.test(before) || /^\W*(?:\w+ )?(?:web ?site|site|app|logo|landing page)\b/.test(before);
  return ASKS_BEFORE.test(before) && !/\b(?:other|some|most|many) \w+ want$/.test(before);
}

// '' when the date is a real day that has not passed. today can be fixed by tests.
export const clock = { today: new Date() };
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export function dateProblem(text) {
  const t = clean(text), m = t.match(new RegExp(FIRM_DATE));
  if (!m) return 'date';
  const slash = m[0].match(/(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  let day, month, year;
  if (slash) {
    [day, month, year] = slash.slice(1).map(Number);
    if (day <= 12 && month <= 12 && day !== month) return 'dayfirst';
    if (month > 12) [day, month] = [month, day];
  } else {
    month = MONTHS.indexOf(m[0].match(new RegExp(`\\b${MONTH}\\b`))[0].slice(0, 3)) + 1;
    day = +m[0].match(/\d{1,2}(?!\d)/)[0]; year = +(m[0].match(/\b\d{4}\b/) || [0])[0];
  }
  if (year && year < 100) year += 2000;
  const isReal = y => { const d = new Date(y, month - 1, day); return month && d.getMonth() === month - 1 && d.getDate() === day && d; };
  const now = new Date(clock.today.getFullYear(), clock.today.getMonth(), clock.today.getDate());
  if (year) return !isReal(year) ? 'nodate' : isReal(year) < now ? 'past' : '';
  // No year: take the next time that day comes round. If it passed this year and is over six months away, the year must be asked.
  if (!isReal(2028)) return 'nodate';
  const next = [0, 1].map(n => isReal(now.getFullYear() + n)).find(d => d && d >= now);
  return !next || (next.getFullYear() > now.getFullYear() && next - now > 183 * 864e5) ? 'year' : '';
}
// "15 January" was read as the next 15 January. The page shows the year, so nobody has to guess.
export function readAs(text) {
  const m = clean(text).match(new RegExp(FIRM_DATE));
  if (!m || /\d{4}|[/-]\d{2}\b/.test(m[0]) || dateProblem(text)) return '';
  const month = MONTHS.indexOf(m[0].match(new RegExp(`\\b${MONTH}\\b`))[0].slice(0, 3)), day = +m[0].match(/\d{1,2}(?!\d)/)[0], now = clock.today;
  const year = now.getFullYear() + (new Date(now.getFullYear(), month, day) < new Date(now.getFullYear(), now.getMonth(), now.getDate()) ? 1 : 0);
  return `${day} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month]} ${year}`;
}
// What a settled line means for the work: something to build, or something the client already has or will bring.
export function standsAs({ quote, topic, side, role }) {
  if (side === 'out') return 'Not included';
  if (role) return role === 'part' ? 'Part of the payment, not the whole budget' : 'Another date, not the final deadline';
  if (!['domain', 'content'].includes(topic)) return 'Included';
  const t = clean(quote), chose = /^client chose:/.test(t), me = chose ? 'you' : '(?:i|we|he|she|they|my \\w+|our \\w+|main|mai|hum)';
  const has = new RegExp(`\\b${me}(?:'ve)?(?: already)? (?:have|has|own|bought|got)\\b|\\balready (?:have|own|ready|there)|\\b(?:is|are) (?:already )?ready\\b|\\b(?:hamare|mere|humare) paas\\b`).test(t);
  const brings = new RegExp(`\\b${me}\\b.*\\b(?:sends?|provide|give|share|supply|write|buy|arrange|handle|set up|prepare|make|take|bhej\\w*|likh\\w*)\\b`).test(t);
  const builder = (chose ? /\bbuilder\b/ : /\b(?:you|aap)(?:'ll| will| can| should| must)? (?:\w+ )?(?:set up|handle|arrange|buy|do|write|provide|take|make|manage)\b/).test(t);
  return builder ? (has || brings ? 'Part client, part builder' : 'Included') : has ? 'Client already has this' : brings ? 'Client provides this' : 'Included';
}

const featureName = q => (FEATURES.find(([, re]) => new RegExp(re).test(clean(q))) || [])[0];
const overlaps = (a, b) => a.start < b.end && b.start < a.end;

// Finds phrases with word lists only.
export function findPhrases(text) {
  const t = clean(text), found = [];
  const WIDE = ['content', 'approval', 'care', 'domain'];          // these take a whole clause, so another point may stand inside it
  const add = (topic, name, start, end, re, listed) => {
    let span = trim(text, start, end);
    if (span.end - span.start < 2) return;
    const inside = re && WIDE.includes(topic) ? found.filter(f => overlaps(f, span)) : [];
    if (inside.length) {                                           // "I will write the text and approve two rounds": look on both sides of it
      const first = Math.min(...inside.map(f => f.start)), last = Math.max(...inside.map(f => f.end));
      for (const [a, b] of [[span.start, first], [last, span.end]]) {
        const m = b > a && [...t.slice(a, b).matchAll(re)][0];
        if (m) { const lead = m[0].match(/^[\s,]*(?:(?:and|aur|&|then)\s+)?/)[0].length, tail = m[0].match(/[\s,]*(?:\b(?:and|aur|then)|&)?\s*$/)[0].length; if (m[0].length - lead - tail > 2) add(topic, name, a + m.index + lead, a + m.index + m[0].length - tail); }
      }
      return;
    }
    const other = roleOf(text, span, topic);
    if (other) span = { start: other.start, end: other.end };
    let m = meaning(text, span, topic);
    if (listed && m.reason === 'plain') m = { side: 'in' };       // it stands in a list that a request word opens
    if (m.whole && span.end <= m.whole.end) span = { start: m.whole.start, end: m.whole.end };
    if (!found.some(f => overlaps(f, span))) found.push({ ...span, topic, name, role: other?.role, listed, reason: m.reason, side: m.side });
  };
  for (const f of FINDERS) {
    for (const m of t.matchAll(f.re)) {
      if (f.topic === 'budget' && !/\b(budget|spend|pay you|can pay|will pay|pay (?:\d|₹|rs|inr|\$)|between|total|advance|deposit|balance|now it is|it is now|max|under|up ?to|cost|quote|within)/.test(clauseAt(text, m.index).full)) continue;
      if (f.topic === 'deliverable' && found.some(x => x.topic === 'deliverable')) break;
      add(f.topic, f.name, m.index, m.index + m[0].length, f.re);
    }
  }
  // Anything else in a list of wishes, such as "with trainer diaries and a mood board". The lists above cannot know every feature.
  // It is shown for the user to read, so nothing the client asked for disappears without a word.
  for (const s of sentences(text)) {
    const body = t.slice(s.start, s.end), thing = found.find(f => f.topic === 'deliverable' && f.start >= s.start && f.end <= s.end);
    if (/\?/.test(body) || EARLIER.test(body)) continue;
    const after = body.match(/\b(?:with|needs?|want|add|includ(?:e|es|ing)|(?:should|must|to|will) have|features?:|support|please put)\b\s*/), tail = body.match(/,?\s*\b(?:(?:is|are|also) )?(?:needed|required|chahiye|a must)\b/);
    let from = -1, to = body.length, asked = false;
    if (thing) { const m = body.slice(thing.end - s.start).match(/^(?:[\s,]*(?:\w+ )?(?:with|having|that has|which has|including|and)\s+|\s*,\s*)/); if (m) { from = thing.end - s.start + m[0].length; asked = thing.side === 'in'; } }
    else if (after) { from = after.index + after[0].length; asked = !/support/.test(after[0]); } else if (tail) { from = 0; to = tail.index; }
    // A bare list: "Website for a hospital: doctors list, lab reports, English and Tamil", or "Room photos, prices, location map".
    const colon = body.indexOf(':');
    if (from < 0 && colon > 0 && /,| and /.test(body.slice(colon)) && !/pages? ?$/.test(body.slice(0, colon))) { from = colon + 1; asked = thing?.side === 'in'; }
    else if (from < 0 && !thing && (body.match(/,/g) || []).length > 1 && !/^\s*(?:i|we|you|he|she|they|it|our|my|hi|hello|dear|please|call|thanks)\b/.test(body)) from = 0;
    if (from < 0) continue;
    for (const m of body.slice(from, to).matchAll(/(?:(?!,|;|\s(?:and|aur|&|but|for|by|so|because|that|which|on|in|from|until|before|within|is|are|as)\s|[.!]).)+/g)) {
      const lead = m[0].match(/^[\s-]*(?:(?:and|aur|&|a|an|the|some|also|our|my|with)\s+)*/)[0].length, words = m[0].slice(lead).replace(/\s+(?:too|also|please|needed|required|chahiye)\s*$/, '').trimEnd();
      if (m.index && /\s(?:for|by|so|because|that|which|on|in|from|until|before|within|is|are|as)\s+$/.test(body.slice(from, from + m.index + lead) + (lead ? '' : ' ')) ) continue;
      if (words.length < 3 || isVague(words) || HEDGE.test(words) || /^\w+ly$|^(?:very |really )?\w+ly\b/.test(words) && !/^(?:family|daily|weekly|monthly|yearly|assembly|early)\b/.test(words) || words.split(/\s+/).length > 4 || /^(?:i|we|you|he|she|they|it|to|no|not|don't|people|customers?|visitors?|users?|everyone|this|that|there|make|do|get|see|be|on|in|from|for|by|at|of|so|because|which|until|before|within|is|are|as|where|when|please|urgently|love|one|nothing|or|new|more|less|good|best|better|great|full|high|low|nice|quality|experienced|lifetime|story|same|regular|proper)\b|\b(?:web ?sites?|site|app|logo|pages?|store|shop|domain|hosting|budget|price|cost|quote|deadline|help|someone|developer|designer|you|me|us|it|this|time|money|thing|something|everything|anything|rounds?|changes|brother|sister|friend|partner|regards|thanks|asap|design|style|colou?rs?|look)\b|\d/.test(words.replace(/^(?!one|single|each|landing|every|web|all|other|more|few|some)([a-z]+(?: [a-z]+)?) page$/, '$1'))) continue;
      const a = s.start + from + m.index + lead, span = { start: a, end: a + words.length };
      if (!found.some(f => overlaps(f, span))) add(/ page$/.test(words) ? 'page_list' : 'features', undefined, span.start, span.end, undefined, asked);
    }
  }
  for (const s of sentences(text)) {                               // "same as we discussed"
    const body = t.slice(s.start, s.end), span = trim(text, s.start, s.end);
    if (EARLIER.test(body) && !found.some(f => overlaps(f, span))) found.push({ ...span, topic: /layout|design|look|colou?r|style/.test(body) ? 'look' : 'features', reason: 'earlier' });
  }
  // "Home, menu and contact pages" names pages. It does not say whether they are separate.
  for (const p of found.filter(f => f.topic === 'page_list' && f.side === 'in')) {
    const m = t.slice(p.end).match(/^ pages\b/);
    if (m && !found.some(f => f.topic === 'structure')) found.push({ start: p.end + 1, end: p.end + 6, topic: 'structure', reason: 'pages' });
  }
  for (const [topic, re] of VAGUE) for (const m of t.matchAll(re)) {
    const span = trim(text, m.index, m.index + m[0].length);
    if (!found.some(f => overlaps(f, span))) found.push({ ...span, topic, reason: 'vague' });
  }
  return found.sort((a, b) => a.start - b.start);
}

// ---------- 6. The review: two checks, then clashes ----------
// ai: null for a basic review, or [{ quote, topic, stance, conflicts_with }] from the server.
// sent: the masked text the AI saw. It has the same length, so positions match the original.
export function review(text, ai, sent = text) {
  const words = findPhrases(text);
  let items = [];
  if (!ai) {
    items = words.map(w => w.side === 'in' || w.side === 'out' ? { ...w, label: 'unclear', reason: 'single', firm: w.side } : { ...w, label: 'unclear' });
  } else {
    words.forEach(w => { w.quote = text.slice(w.start, w.end); });
    const plain = words.map(w => ({ ...w }));
    findClashes(plain, text);
    plain.forEach((p, n) => { words[n].clash = p.clash; });
    // 1. Evidence check. A long phrase that holds several points is split, so a firm point cannot carry an open one along.
    const marks = ai.flatMap(a => {
      const at = locate(sent, a.quote), inside = at ? words.filter(w => w.start >= at.start && w.end <= at.end) : [];
      return !at ? [] : inside.length > 1 ? inside.map(w => ({ ...a, at: w, topic: w.topic })) : [{ ...a, at }];
    });
    for (const a of marks) {
      let span = { start: a.at.start, end: a.at.end };
      // 2 and 3. AI stance and word check. The AI's topic never makes the check easier:
      // where the code knows the phrase its own topic wins, and the lighter topics need the code's own full statement.
      const own = words.find(w => overlaps(w, span) && w.end - w.start >= (span.end - span.start) / 2);
      const topic = own && (own.topic === 'page_list' || a.topic !== 'deliverable') ? own.topic : a.topic;
      if (own?.topic === 'page_list' || own?.role) span = { start: own.start, end: own.end };   // "Home and Contact pages": the names are one point, "pages" is another
      // "our company website": when only the longer wording fails, the code's own plain words for the thing being made are used.
      const what = a.topic === 'deliverable' && !meaning(text, span, topic).side && words.find(w => w.topic === 'deliverable' && w.side && w.start >= span.start && w.end <= span.end);
      const m0 = what ? { side: what.side } : own?.reason === 'pages' ? { reason: 'pages' } : meaning(text, span, !own && FULL_TOPICS.includes(topic) ? 'other' : topic);
      const m = own?.listed && m0.reason === 'plain' && span.start >= own.start && span.end <= own.end ? { side: 'in' } : m0;
      if (what) span = { start: what.start, end: what.end };
      if (m.whole && span.end <= m.whole.end && (m.reason || m.side === 'out')) span = { start: m.whole.start, end: m.whole.end };
      const hit = words.find(w => w.clash && overlaps(w, span));  // the client's own words already disagree
      if (hit?.topic === 'page_list' && span.start >= hit.start && span.end <= hit.end) span = { start: hit.start, end: hit.end };
      if (items.some(i => overlaps(i, span))) continue;
      const want = { wanted: 'in', refused: 'out' }[a.stance];
      const item = { ...span, topic, role: own?.role, name: topic === 'features' ? featureName(text.slice(a.at.start, a.at.end)) : undefined };
      const open = words.find(w => !w.side && overlaps(w, span));  // the code already found an open point in these words
      if (want && want === m.side && !open) Object.assign(item, { label: 'confirmed', side: want });
      else Object.assign(item, { label: 'unclear', reason: m.reason || open?.reason || 'ai' });
      const other = (a.conflicts_with || []).find(q => { const o = locate(sent, q); return o && !overlaps(o, span) && !own?.role && !words.some(w => w.role && overlaps(w, o)); });
      if (hit || other) Object.assign(item, { label: 'unclear', side: undefined, reason: 'clash', clash: hit ? hit.clash : other });
      items.push(item);
    }
    for (const w of words) if (!items.some(i => overlaps(i, w))) items.push(w.side ? { ...w, label: 'unclear', reason: 'missed', firm: w.side } : { ...w, label: 'unclear' });
  }
  // What is being made: if it is only mentioned, the user may say yes. It cannot settle any decision by itself.
  for (const i of items) if (i.topic === 'deliverable' && i.reason === 'plain') Object.assign(i, { reason: 'mention', firm: 'in' });
  items.forEach(i => { i.quote = text.slice(i.start, i.end); });
  findClashes(items, text);                                            // 4. nothing else disagrees
  return items.sort((a, b) => a.start - b.start).map((i, n) => ({ ...i, id: 'i' + n }));
}

const WORDNUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
export const splitList = q => q.split(/,\s*(?:and |& )?|\s+(?:and|&|aur)\s+|\//i).map(s => s.trim()).filter(Boolean);
const pageCount = q => { const m = clean(q).match(new RegExp(`(${NUM})[- ]pages?`)); return m ? +m[1] || WORDNUM[m[1]] : 0; };
const isNames = i => i.topic === 'page_list' && !pageCount(i.quote) && !/\bonly (?:those|these)\b/i.test(i.quote);

// Who does it: 'client', 'builder' or '' when the words do not say, or name both.
function doer(quote) {
  const t = clean(quote), b = /\b(?:you|aap)\b(?! can (?:see|find))|\bplease (?:buy|arrange|set up|write|get|register|provide|take)\b/.test(t), c = /\b(?:i|we|he|she|they|my \w+|main|mai|hum)\b|\b(?:hamare|mere) paas\b|\balready (?:have|ready)\b/.test(t);
  return b === c ? '' : b ? 'builder' : 'client';
}
const COLOURS = new RegExp(`\\b${COLOUR}\\b`, 'g');
const share = (a, b, re) => { const x = clean(a).match(re) || [], y = clean(b).match(re) || []; return x.length && y.length ? x.some(w => y.includes(w)) : null; };
const roundsIn = q => { const t = clean(q); if (/\bunlimited|no limit|any number\b/.test(t)) return 99; const m = t.match(new RegExp(`\\b(${NUM}) (?:rounds?|revisions?|changes)`)); return m ? +m[1] || WORDNUM[m[1]] : 0; };

export function findClashes(items, text = '') {
  const clash = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) Object.assign(x, { label: 'unclear', side: undefined, firm: undefined, reason: 'clash', clash: y.quote }); };
  const pairs = (list, test) => list.forEach((a, i) => list.slice(i + 1).forEach(b => test(a, b) && clash(a, b)));
  const norm = i => clean(i.quote).replace(/\b(by|before|on|budget|is|max|under|up to)\b|[^a-z0-9]/g, '');
  const usable = i => !i.role && !['hedge', 'condition', 'question'].includes(i.reason);
  pairs(items.filter(i => i.topic === 'deadline' && i.reason !== 'vague' && usable(i)), (a, b) => norm(a) !== norm(b));
  pairs(items.filter(i => i.topic === 'budget' && /\d/.test(i.quote) && usable(i)), (a, b) => norm(a) !== norm(b));
  pairs(items.filter(i => i.topic === 'features' && i.name), (a, b) => a.name === b.name && (a.side || a.firm) !== (b.side || b.firm) && !(a.name === 'payment' && /\bcash\b/i.test(a.quote) !== /\bcash\b/i.test(b.quote)));
  // Two firm statements about the same decision that cannot both be true.
  const firm = topic => items.filter(i => i.topic === topic && !i.role && (i.side || i.firm)), sideOf = i => i.side || i.firm;
  pairs(firm('structure'), (a, b) => /\bone\b|single|sections/i.test(a.quote) !== /\bone\b|single|sections/i.test(b.quote));
  pairs(firm('content'), (a, b) => doer(a.quote) && doer(b.quote) && doer(a.quote) !== doer(b.quote) && share(a.quote.replace(/\b(?:content|copy|wording|writing|articles)\b/gi, 'text').replace(/\b(?:pictures?|pics|images?|photo)\b/gi, 'photos'), b.quote.replace(/\b(?:content|copy|wording|writing|articles)\b/gi, 'text').replace(/\b(?:pictures?|pics|images?|photo)\b/gi, 'photos'), /\b(?:text|photos|videos?)\b/g) === true);
  pairs(firm('domain'), (a, b) => doer(a.quote) && doer(b.quote) && doer(a.quote) !== doer(b.quote) && share(a.quote, b.quote, /\b(?:domain|hosting)\b/g) === true);
  pairs(firm('approval'), (a, b) => roundsIn(a.quote) && roundsIn(b.quote) && roundsIn(a.quote) !== roundsIn(b.quote));
  pairs(firm('care'), (a, b) => sideOf(a) !== sideOf(b));
  const line = i => sentences(text).findIndex(s => i.start >= s.start && i.start < s.end);
  pairs(firm('look'), (a, b) => share(a.quote, b.quote, COLOURS) === false && line(a) !== line(b) && ![a, b].some(i => /\b(?:background|buttons?|headings?|headers?|footer|accents?|borders?)\b/.test(clean(text.slice(i.end, i.end + 14)))));
  const names = items.filter(isNames), counts = items.filter(i => i.topic === 'page_list' && pageCount(i.quote));
  if (names.length === 1) for (const c of counts) if (pageCount(c.quote) < splitList(names[0].quote).length) clash(names[0], c);
  pairs(counts, (a, b) => pageCount(a.quote) !== pageCount(b.quote));
}

// ---------- 7. Templates: the decisions, their two readings and hand-set scores ----------
const D = (id, title, a, b, split, changes, core, ask, reason) => ({ id, title, a, b, split, changes, core, ask, reason });
export const TEMPLATES = {
  website: [
    D('features', 'Features', 'A chat button', 'Cart and payment', 3, ['page_list', 'content', 'done', 'domain'], true, 'What should visitors be able to do on the website?', 'A feature can add pages, text, tests and hosting needs.'),
    D('page_list', 'Page list', 'Only the pages named', 'Extra pages as needed', 3, ['content', 'structure'], true, 'Which pages do you want? For example: home, about and contact.', 'More pages need more text and affect how they are laid out.'),
    D('deadline', 'Deadline', 'A small version this week', 'The full version next month', 2, ['features', 'page_list'], true, 'What date do you need it live?', 'A short deadline can cut features and pages.'),
    D('done', 'Definition of done', 'Live on your own address', 'Files handed over', 2, ['domain', 'approval'], true, 'What must be working for you to call it finished?', '“Live” needs a domain, and someone must agree that it is done.'),
    D('content', 'Content', 'You send all text and photos', 'The builder writes the text', 2, ['approval'], true, 'Who will write the text for the pages?', 'Text written by the builder needs approval.'),
    D('budget', 'Budget', 'A fixed amount first', 'A quote after the scope is agreed', 2, ['features', 'page_list', 'look'], false, 'Do you have a fixed budget, or should I quote after we agree what is included?', 'A fixed amount limits features, pages and design time.'),
    D('look', 'Look', 'Follow the existing logo', 'Design a new style', 2, ['approval'], false, 'Should I follow your logo and colours, or design a new style?', 'A new style needs someone to approve it.'),
    D('domain', 'Domain and hosting', 'You already have both', 'The builder sets up both', 2, ['care'], false, 'Do you already have a domain name and hosting, or should I set them up?', 'Whoever sets up hosting often looks after it later.'),
    D('structure', 'Page structure', 'Sections of one page', 'Separate pages', 2, [], false, 'Should these be separate pages, or sections of one long page?', 'Does not change another decision.'),
    D('approval', 'Approval and changes', 'One person, two rounds of changes', 'Several people, no limit', 2, [], false, 'Who approves the work, and how many rounds of changes are included?', 'Does not change another decision.'),
    D('care', 'Care after launch', 'None', 'Monthly updates', 1, [], false, 'After launch, do you need updates and care, or none?', 'Does not change another decision.'),
  ],
  other: [
    D('deliverables', 'What is handed over', '', '', 2, [], true, 'What exactly should I hand over at the end? For example: which files or versions.'),
    D('features', 'What it must do or show', '', '', 2, [], true, 'What must it do or show?'),
    D('content', 'What the client supplies', '', '', 2, [], true, 'What will you supply? For example: text, images or a logo.'),
    D('deadline', 'Deadline', '', '', 2, [], true, 'What date do you need it?'),
    D('done', 'Definition of done', '', '', 2, [], true, 'What must be true for you to call it finished?'),
  ],
};

// Questions for features that have two normal builds.
export const READINGS = {
  order: ['When someone wants to order, should they message you, pay on the website, or something else?', 'They message you', 'They pay on the website'],
  booking: ['When someone wants to book, should they contact you, pick a time on the website, or something else?', 'They contact you', 'They pick a time on the website'],
  payment: ['How should people pay: through a payment link you send, on the website itself, or something else?', 'Through a payment link', 'On the website itself'],
  login: ['Who needs to log in: only your staff, every visitor with their own account, or someone else?', 'Only staff', 'Every visitor has an account'],
  dashboard: ['What should you be able to change yourself: nothing, all text and photos, or something else?', 'Nothing', 'All text and photos'],
  donations: ['How should people donate: to an account you show, on the website itself, or something else?', 'To an account shown on the page', 'On the website itself'],
};

// ---------- 8. Where things stand ----------
const settlesText = q => /\b(text|content|copy|wording|writing|articles|everything)\b/i.test(q);
const hasRounds = q => new RegExp(`\\b(?:${NUM}|no|unlimited|any number of) (?:rounds?|revisions?|changes)|no limit`).test(clean(q));
const isClosed = (text, i) => /\b(only|just|exactly|sirf|no other|nothing else)\b/.test(clauseAt(text, i.start).words);

// state: { text, type, items, answers }   answers[key]: { kind: 'client' | 'builder', text, source, ok, none }
// none: the builder suggests this decision is not needed for the job. It still needs the client's OK.
export function standing({ text, type, items, answers }) {
  const list = TEMPLATES[type], known = new Set(list.map(d => d.id));
  const home = i => {                                            // the decision a phrase belongs to
    if (type === 'website' && i.topic === 'features' && PAGE_TOPICS.includes(i.name) && i.label === 'unclear' && i.reason !== 'clash') return 'page_list';
    return known.has(i.topic) ? i.topic : 'features';
  };
  const keyOf = i => home(i) === 'features' && type === 'website' ? 'features:' + (i.name || i.id) : home(i);
  const firm = i => i.label === 'confirmed';
  const settled = a => a && (a.kind === 'client' || a.ok);
  const names = items.filter(i => (i.side || i.firm) === 'in' && i.edited === undefined && isNames(i)).flatMap(i => splitList(i.quote));

  const questions = [];
  const decisions = list.map(d => {
    const mine = items.filter(i => home(i) === d.id && i.topic !== 'deliverable' && !i.role);   // a draft date or an advance settles nothing
    const sure = mine.filter(firm), open = items.filter(i => home(i) === d.id && !i.role && !firm(i) && (i.topic !== 'deliverable' || !['single', 'missed', 'mention', 'lowered', 'edited'].includes(i.reason)));
    let partial = false, done;
    if (d.id === 'features' && type === 'website') {
      const keys = [...new Set(open.map(keyOf))].filter(k => !settled(answers[k]));
      const any = sure.some(i => i.side === 'in') || Object.keys(answers).some(k => k.startsWith('features') && settled(answers[k]));
      done = !keys.length && !!any;
      (keys.length ? keys : done ? [] : ['features']).forEach(k => questions.push({ key: k, d, items: open.filter(i => keyOf(i) === k) }));
    } else {
      const enough = {
        page_list: () => sure.some(i => isClosed(text, i) || names.length && pageCount(i.quote) === names.length),
        content: () => type === 'other' ? sure.length > 0 : sure.some(i => settlesText(i.quote)),
        deliverables: () => false,
        approval: () => sure.some(i => hasRounds(i.quote)),
        domain: () => sure.some(i => standsAs(i) !== 'Included' || doer(i.quote)),   // "we need hosting" does not say who gets it
      }[d.id] || (() => sure.length > 0);
      partial = sure.length > 0 && !enough();
      // A line that was reworded or lowered after the answer opens the decision again.
      const reopened = mine.some(i => i.at > (answers[d.id]?.at || 0));
      done = (settled(answers[d.id]) && !reopened) || (enough() && !open.length);
      if (!done) questions.push({ key: d.id, d, items: open });
    }
    const a = answers[d.id];
    const status = done ? (a?.none ? 'Not needed' : 'Agreed') : a ? (a.text ? 'Waiting for the client’s OK' : 'Left to you') : 'Needs an answer';
    return { ...d, done, status, sure, open, partial, waiting: !!a && !settled(a), missing: !done && (!open.length || partial) && !a };
  });

  const isOpen = id => decisions.some(d => d.id === id && !d.done);
  decisions.forEach(d => { d.score = d.split + Math.min(3, d.changes.filter(isOpen).length); });
  const order = id => decisions.findIndex(d => d.id === id), score = q => decisions[order(q.d.id)].score;
  questions.sort((x, y) => y.d.core - x.d.core || score(y) - score(x) || order(x.d.id) - order(y.d.id));
  questions.forEach(q => { q.score = score(q); Object.assign(q, ask(q, names, type)); });

  const core = decisions.filter(d => d.core).every(d => d.done), all = decisions.every(d => d.done);
  return {
    decisions, questions, names, core, ready: type === 'website' && all,
    settled: decisions.filter(d => d.done).length,
    counts: { confirmed: items.filter(firm).length, unclear: items.filter(i => !firm(i) && !settled(answers[keyOf(i)])).length, missing: decisions.filter(d => d.missing).length },
    isAnswered: i => !firm(i) && settled(answers[keyOf(i)]),
  };
}

const said = i => `You said “${i.quote}”. `;
function ask({ key, d, items }, names, type) {
  const i = items.find(x => !x.firm) || items[0], name = key.split(':')[1], pair = READINGS[name];
  const base = { a: pair ? pair[1] : d.a, b: pair ? pair[2] : d.b };
  // "pick" lists the readings that answer the question by themselves. "A fixed amount" does not: which amount?
  base.pick = pair || ['content', 'done', 'look', 'domain', 'structure', 'care'].includes(d.id) ? [base.a, base.b] : d.id === 'budget' ? [base.b] : [];
  if (d.id === 'page_list' && names.length) {
    const extra = items.filter(x => x.reason !== 'clash').map(x => x.name).filter(Boolean);
    return { ...base, a: 'Only those pages', b: 'More pages', pick: ['Only those pages'], q: `Are ${names.join(', ').replace(/, ([^,]*)$/, ' and $1')} the only pages in this job, or should it include others${extra.length ? ', such as the ' + extra.join(' or ') : ''}?` };
  }
  if (!i) return { ...base, q: d.ask };
  if ((i.firm || i.side) === 'out' && !i.clash) return { a: 'Yes, leave it out', b: 'No, include it', pick: ['Yes, leave it out', 'No, include it'], q: said(i) + 'So I leave that out of this job. Is that right?' };
  if (d.id === 'deadline' && { year: 1, nodate: 1, past: 1, dayfirst: 1 }[i.reason]) return { ...base, q: said(i) + { year: 'Which year do you mean?', nodate: 'That day is not in the calendar. What is the right date?', past: 'That date has passed. What date do you need it live?', dayfirst: 'Is that written day first or month first?' }[i.reason] };
  if (i.reason === 'range') return { ...base, pick: [], q: said(i) + 'What is the most you want to spend?' };
  if (i.clash) return { ...base, a: i.quote, b: i.clash, pick: [i.quote, i.clash], q: `You said “${i.quote}” and also “${i.clash}”. Which one is right?` };
  if (i.reason === 'earlier') return { a: '', b: '', pick: [], q: said(i) + 'Can you send me that detail again?' };
  if (pair && ['wide', 'plain', 'single', 'missed', 'ai', 'lowered', 'edited'].includes(i.reason)) return { ...base, q: pair[0] };
  if (d.id === 'look' || i.topic === 'look') return { ...base, q: said(i) + (type === 'website' ? 'Can you show me a website you like, or should I follow your logo?' : 'Can you show me an example you like?') };
  if (d.id === 'features' || i.topic === 'features') return { a: 'Yes, include it', b: 'No, leave it out', pick: ['Yes, include it', 'No, leave it out'], q: said(i) + (i.reason === 'condition' ? 'What should I plan for in this job?' : 'Is that part of this job, or not?') };
  if (d.id === 'structure') return { ...base, q: d.ask };
  return { ...base, q: said(i) + d.ask };
}

// ---------- 9. Client answers go through the same checks ----------
// What an answer must contain before it can settle a decision. "Lol" and "hello" do not.
const PAGES_ANSWER = "\\b(?:only|just|those|these|nothing (?:else|more)|no (?:more|other|others|extra)|that(?:'s| is) (?:it|all)|those are all|sirf|bas|as named)\\b";
const JUNK = /\b(?:yes|please|hmm+|same|you know|anything|soon|asap|as possible|good|ok|okay|thanks?|do|it|normal|standard|simple|nice|both|all|next|week|month|cheap|free|lol|haha|hello|hi|hey|check|with|my|brother|sister|partner|friend|knows?|like|others?|sites?|websites?|something|some|few|a|an|the|pages?|many|unlimited|as|is|what|stuff|things?|etc|usual|everything|or|and|of|for|to|in)\b/g;
const ANSWERS = {
  page_list: [new RegExp(`\\b${PAGE}\\b|[a-z]+, ?[a-z]+|\\b(?!more\\b|extra\\b|other\\b|some\\b|few\\b|many\\b|the\\b|all\\b)[a-z]{3,} page\\b`), 'That does not name the pages. Write their names, or “only those pages”.'],
  content: [/\b(?:i|we|you|me|us|he|she|they|builder|client|writer|my \w+|our \w+|main|mai|hum|aap)\b.*\b(?:write|writes|send|sends|provide|provides|give|gives|supply|share|prepare|make|do|have|has|handle|take|bring|text|content|photos?|likh\w*|bhej\w*)\b|\b(?:text|content|photos?|images|everything) (?:is|are) (?:already )?ready\b|\b(?:text|content|photos?) (?:from|by) \w+|\b(?:likh|bhej)\w*\b|^(?:me|us|you|i will|we will|i'll|we'll|i do|i can|we can)[.!]?$/, 'That does not say who supplies the text. Write who, such as “I will write it”.'],
  done: [/\b(?:live|online|opens?|open|works?|working|reach\w*|receiv\w*|gets?|arriv\w*|published|launch\w*|deliver\w*|hand(?:ed)?|files?|orders?|book\w*|pay\w*|test\w*|loads?|log ?in|see|view|use|submit\w*|shows?|appears?|sent|upload\w*|chal\w*|comes?|e-?mails?)\b/, 'That cannot be checked. Write what must be working, such as “orders reach my phone”.'],
  look: [new RegExp(`\\b(?:logos?|brand\\w*|colou?rs?|${COLOUR}|theme|new (?:style|design|look|one)|style|designs?|template|example|link|existing|dark|light|brochure|sample|reference|board|visiting card|packaging|same as (?:our|my|the))\\b|\\blike (?!others?\\b|other\\b|every|any|this\\b|that\\b|it\\b|you\\b|normal)\\w+|\\.(?:com|in|org)\\b`), 'That does not settle the look. Ask for an example site, the logo, or the colours.'],
  domain: [/\b(?:have|has|own|bought|buy|set ?up|sets up|handle|arrange|get|register\w*|transfer|need|existing|paas|domain|hosting|neither|builder|lena|le lo|with (?:us|me)|(?:us|me) (?:already|only))\b|\.(?:com|in|org)\b/, 'That does not say who has the domain and hosting. Write who has them or who sets them up.'],
  structure: [/\bseparate|sections?\b|\b(?:one|single)\b|\bscroll\w*|\bmulti\w*|\balag\b|\b(?:different|individual|own) pages?\b|\beach\b/, 'Separate pages, or one long page? Write which.'],
  care: [/\b(?:no|none|nothing|nahi|nahin|not needed|fixes|(?:small|minor) changes|monthly|weekly|yearly|updates?|maintenance|maintain|support|care|months?|years?|once|builder)\b|\b(?:i|we|you)\b.*\b(?:do|handle|manage|look after|take care|update)\b/, 'That does not say what happens after launch. Write “none”, or what updates are needed.'],
};
export const isDelegated = t => DELEGATED.test(clean(t));
export function checkAnswer(id, answer, names = []) {
  const t = clean(answer).trim();
  if (t.length < 2) return 'Write what the client said.';
  if (DELEGATED.test(t)) return '';
  if (!/[a-z0-9]/.test(t)) return 'Write what the client said.';
  if (/\?/.test(t)) return 'That is a question, not an answer.';
  if (UNDECIDED.test(id === 'approval' && hasRounds(t) ? t.replace(/\bdecide\b/, '') : t)) return 'The client has not decided yet. Ask them to choose, or to say “you decide”.';
  if (id === 'deadline') {
    const dates = [...t.matchAll(new RegExp(FIRM_DATE, 'g'))].map(m => ({ start: m.index, end: m.index + m[0].length }));
    const final = dates.filter(d => !roleOf(answer, d, 'deadline'));
    if (dates.length && !final.length) return 'That date is for a draft or another step. Ask when the finished work must be live.';
    if (final.length > 1) return 'There are two dates in that answer. Ask which one is the deadline.';
    const problem = { year: 'That day has passed this year. Write the year too.', date: 'That is not an exact date yet. Ask for a day and month, such as 15 January.', nodate: 'That date does not exist.', past: 'That date has already passed.', dayfirst: 'Is that day first or month first? Write it like 3 April.' }[dateProblem(final.length ? t.slice(final[0].start, final[0].end) : t)];
    if (problem) return problem;
    if (HEDGE.test(t) || TOGETHER.test(t) || NEGATIVE.test(t) || /\b(?:after|around|about)\b/.test(t)) return 'That is not a firm date yet. Ask for one exact day.';
    return '';
  }
  if (HEDGE.test(id === 'look' ? t.replace(/\bsomething like\b/, 'like') : t)) return 'That is not a firm answer yet. Ask the client to choose, or to say “you decide”.';
  if (TOGETHER.test(t)) return 'That answer has a condition or preference in it. Ask which one to plan for.';
  if (EARLIER.test(t)) return 'That points to an earlier chat. Write down what was agreed.';
  if (/^(?:yes|yeah|ok|okay|sure|haan|fine|yes please|both|all|all of them|same|done|good|great|nice|thanks|thank you|do it)[.!]*$/.test(t)) return 'Yes to which one? Write what the client chose.';
  if (/^no[.!]?$/.test(t) && id !== 'care') return 'No to which one? Write what the client chose.';
  if (id === 'page_list' && !names.length && !new RegExp(`\\b${PAGE}\\b|,`).test(t)) return 'No page has been named yet. Write the names of the pages.';
  if (id === 'page_list' && /\bnot (?:the )?only\b/.test(t)) return 'Which other pages? Write their names.';
  if (id === 'approval' && !hasRounds(t)) return 'How many rounds of changes? Write the number, or that there is no limit.';
  if (id === 'page_list' && /^(?:more|extra|other|some) pages?/.test(t)) return 'Which pages? Write their names.';
  if (id === 'budget' && isRange(t)) return 'That is a range. Ask for the most they want to spend.';
  if (id === 'budget' && !/\d[\d,]{2,}|\d ?(?:k|lakhs?|thousand)\b|(?:₹|rs\.?|\$) ?\d|quote/.test(t)) return 'There is no amount in that answer. Write the amount, or that the client wants a quote.';
  if (id === 'look' && isVague(t) && !/logo|colou?r|like|\.(?:com|in)/.test(t)) return 'That can still mean many styles. Ask for an example or the logo colours.';
  if (ANSWERS[id] && !ANSWERS[id][0].test(t) && !(id === 'page_list' && names.length && new RegExp(PAGES_ANSWER).test(t))) return ANSWERS[id][1];
  if (id === 'features' && !t.replace(JUNK, ' ').replace(/[^a-z]/g, '').length) return 'That does not say what to build. Ask what visitors should be able to do.';
  if (['look', 'structure', 'domain', 'budget'].includes(id) && /\bor\b/.test(t) && !NEGATIVE.test(t)) return 'That names a choice. Ask which one.';
  if (id === 'done' && subjective(t)) return 'You could not both check that. Ask what must be working.';
  return '';
}

// Splits a pasted reply into sentences and suggests which open questions each one answers.
// "I will write the text and approve two rounds" answers two, so it becomes two rows with the client's words for each.
export function readReply(reply, questions) {
  const has = k => questions.some(q => q.key === k);
  // "I will write the text and you decide the look" holds one answer and one "you decide".
  const turn = /(?:,|\s+and|\s+but)+\s+(?=(?:you|u) (?:can )?(?:decide|choose|pick)\b)|(?<=\b(?:you|u) (?:can )?(?:decide|choose|pick)\b[^,.!?]{0,30})(?:,|\s+and|\s+but)+\s+(?=(?:i|we)\b)/g;
  const parts = sentences(reply).flatMap(s => {
    const out = []; let from = s.start;
    for (const m of clean(reply.slice(s.start, s.end)).matchAll(turn)) { out.push({ start: from, end: s.start + m.index }); from = s.start + m.index + m[0].length; }
    return [...out, { start: from, end: s.end }];
  });
  return parts.flatMap(s => {
    const span = trim(reply, s.start, s.end), quote = reply.slice(span.start, span.end), t = clean(quote), marks = [];
    const mark = (key, start, end, hint) => { if (has(key) && !marks.some(m => m.key === key)) marks.push({ key, start, end, hint }); };
    const phrases = findPhrases(quote), done = phrases.find(p => p.topic === 'done');
    for (const p of phrases) {
      if (p.role || (done && p.start > done.start)) continue;      // in "done when orders reach my phone", orders are part of the test
      const k = p.topic === 'features' ? 'features:' + p.name : p.topic;
      mark(has(k) ? k : p.topic === 'features' && has('features') ? 'features' : PAGE_TOPICS.includes(p.name) ? 'page_list' : p.topic === 'look' ? 'features' : k, p.start, p.end);
    }
    for (const [key, re] of [['care', /\bcare\b/], ['look', /\b(?:look|design|style)\b/], ['page_list', /\bpages?\b/]]) {
      const m = t.match(re);
      if (m && !(done && m.index > done.start) && !(key === 'page_list' && /\bseparate|sections|one page|single page|\btext\b/.test(t))) mark(key, m.index, m.index + m[0].length, true);
    }
    if (!marks.length && METHOD.test(t)) { const q = questions.find(q => READINGS[q.key.split(':')[1]]); if (q) marks.push({ key: q.key, start: 0, end: t.length }); }
    if (marks.length < 2) return [{ quote, key: marks[0]?.key || '' }];
    marks.sort((a, b) => a.start - b.start);
    const groups = [{ from: 0, marks: [marks[0]] }];
    marks.slice(1).forEach((m, n) => {
      const a = Math.max(...marks.slice(0, n + 1).map(x => x.end)), gap = m.start > a && [...t.slice(a, m.start).matchAll(/[,;]\s*(?:and |but |aur |then )?|\s+(?:and|but|aur|then|&)\s+/g)].pop();
      if (gap) { groups.at(-1).to = a + gap.index; groups.push({ from: a + gap.index + gap[0].length, marks: [m] }); } else groups.at(-1).marks.push(m);
    });
    return groups.flatMap(g => {
      const at = trim(quote, g.from, g.to ?? quote.length), sure = g.marks.filter(m => !m.hint);
      return (sure.length ? sure : g.marks.slice(0, 1)).map(m => ({ quote: quote.slice(at.start, at.end), key: m.key }));
    });
  });
}

// Page names in an answer, leaving out "no blog".
export const pagesIn = t => clean(t).split(/[,.;]|\band\b|\baur\b/).filter(p => !NEGATIVE.test(p) && !/without/.test(p)).flatMap(p => (p.match(new RegExp(`\\b${PAGE}\\b`)) || []).slice(0, 1));

// ---------- 10. Edits ----------
export const sameWords = (a, b) => clean(a).replace(/\s+/g, ' ').trim() === clean(b).replace(/\s+/g, ' ').trim();
