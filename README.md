# BriefReady

Live site: https://briefready-ecru-mu.vercel.app

Paste a client's vague project request. Get a brief that only repeats what the client said, and the questions to ask next.

Team amaravanimeka (Rohith Meka, solo). MeetAndHack, final round.

![Two builders reading the same message](docs/img/4-two-builders.png)

## Run it

You need [Node.js](https://nodejs.org) 22 or newer. There is nothing to install.

```
git clone https://github.com/rohithmeka/briefready.git
cd briefready
npm start
```

Open http://localhost:3000. The basic review works straight away, without a key.

To turn on the AI review, copy `.env.example` to `.env`, add your key, and start again.

| Variable | Needed? | What it is |
|---|---|---|
| `GEMINI_API_KEY` | For the AI review only | A key from [Google AI Studio](https://aistudio.google.com/apikey) |
| `GEMINI_MODEL` | No | Use one model instead of the default list in `api/review.js` |

## Put it online

Import the repository in Vercel, add `GEMINI_API_KEY` under Environment Variables, and deploy. No build settings are needed.

## How it works

1. **Paste.** The message stays in your browser.
2. **Preview.** Phone numbers, emails and links are masked. Passwords, keys and card numbers must be removed. You can hide any other word.
3. **Find.** Gemini marks phrases and gives each one a stance: wanted, refused, conditional, later or unsure. It never writes the brief.
4. **Check.** Code confirms that each phrase is really in the message, then checks that it is plainly asked for ("add a gallery"), with no warning word. **Confirmed needs the AI and the code to agree.** Anything else is Unclear.
5. **Compare.** Code goes through eleven decisions and ranks the open ones with a visible score.
6. **Answer.** Client replies go through the same checks. The brief is Ready only when all eleven decisions have an outcome the client agreed to. Budget, approval or care can be marked "Not needed", but only with the client's OK.

If the AI is off or fails, the basic review runs in the browser. The word check is then the first yes, and you give the second.

| File | What it does |
|---|---|
| `public/rules.js` | Every rule: evidence, meaning, clashes, decisions, scores, answers |
| `public/app.js` | The page |
| `api/review.js` | The only server code. Calls Gemini, saves nothing |
| `server.js` | Runs the site on your computer. Vercel does not use it |
| `tests/` | Automatic tests, 40 labelled messages, 10 mixed Hindi and English messages, and 111 attack sentences |
| `docs/BROWSER_TESTS.md` | The log of the last browser run, written by the test itself |
| `docs/USER_TEST.md` | The sheet for testing with real people |
| `scripts/evaluate.js` | Scores the labelled messages |

## Test it

```
npm test                    45 automatic tests
npm run junk                3,000 random plays with junk answers
npm run evaluate tune       20 messages used while building
npm run evaluate unseen     10 messages kept aside until the rules were finished
npm run evaluate mixed      10 mixed Hindi and English messages
npm run evaluate fresh      10 messages written after the first fix
python tests/browser/walkthrough.py            41 checks in a real browser (setup is at the top of the file)
npm run check-live https://your-site.vercel.app    checks the published site with the real Gemini
```

With a key set, `evaluate` also scores the full AI review and compares it with the same AI told only "do not assume". Results are saved in `results/`. First runs, before any fixes, are kept in the files ending `-first-run.md`.

## Known limits

- On first runs with the real Gemini, 5 of 33 open phrases were wrongly Confirmed (15%). The same AI with a plain "do not assume" prompt did it for 12 of 33. After the fixes, the same messages gave 0 of 36, but other wordings can still get through. Details are in `docs/SUBMISSION.md`.
- Word lists miss unusual wording. In the first run on unseen messages, the word check found 86% of the stated points, below the 90% target.
- Cruel wording can still fool the code if the AI is wrong at the same moment. In the last fresh batch of 25 attack sentences, 16 got through on the first run. They are fixed, but new ones will exist.
- The strict rule means some real requests stay Unclear and cost one extra question. That is the intended trade.
- The labels for the test messages were written by the same author as the rules.
- If someone records an answer the client never gave, the app cannot tell. It only shows how the answer arrived, such as WhatsApp or phone.
- Mixed Hindi and English works in Roman letters only.
- Projects that are not websites get a basic review: labels, quotes and five questions. No drawings and no Ready mark.
- The site has no limit on how often one visitor can use the AI. If the free quota runs out, the basic review takes over.

## Disclosure

- **AI assistance:** Claude (Anthropic) was used for research, planning, writing the code and tests, and drafting the documents. All product code was written after the build window opened on 31 December 2026, 10:00 AM IST.
- **Services:** Google Gemini API, Vercel.
- **Fonts:** Schibsted Grotesk and Literata, both under the SIL Open Font License.
- **Libraries, templates, datasets:** none. The bakery and other sample messages are made up.
- **Idea credit:** ClarifyGPT (Mu et al., 2023) showed that disagreement between solutions reveals an unclear request.
