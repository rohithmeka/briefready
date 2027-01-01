# Final round submission: BriefReady, team amaravanimeka

## 1. Project link
https://briefready-ecru-mu.vercel.app

## 2. Repository
https://github.com/rohithmeka/briefready

## 3. Product PDF
docs/BriefReady_Final.pdf

## 4. Features
All of these work now.
- Paste a request, or try one of three examples
- Preview of exactly what is sent to the AI, with automatic masking and any word hideable
- Passwords, keys and card numbers must be removed before a review
- AI review, and a basic review that sends nothing
- Confirmed (Included or Not included), Unclear and Missing, each with the client's words
- Click a phrase to see it in the original message
- Clash finder for dates, budgets, page counts, and yes against no
- Eleven website decisions with a visible score
- Up to five ranked questions, copied in one click
- Drawing of two websites that both fit the message
- Client answers one by one, or by pasting a whole reply, where one sentence can answer several questions
- Answers that decide nothing, such as "we will see", are refused
- What the client already has or will bring is listed apart from the work
- "Neither" answers in the client's own words
- "You decide" needs a written choice and the client's OK
- "Not needed for this job" for budget, approval and care, also with the client's OK
- A status for every decision: Agreed, Not needed, Waiting for the client's OK, Left to you, or Needs an answer
- Dates must be real, exact and not in the past
- Core settled and Ready
- Editable brief: a reworded line becomes a builder's note and opens the point again
- Checklist, copy, and print or save as PDF
- Mixed Hindi and English in Roman letters
- Basic review for logos, apps and other projects

## 5. Architecture and implementation
A plain HTML, CSS and JavaScript page and one serverless function. The function sends the masked message to Gemini and gets back phrases, topics and stances as fixed JSON. It saves and logs no messages. All decisions are made in `public/rules.js`: does the phrase exist in the message, is it plainly asked for, does another phrase disagree. The AI's reply is never shown to the user. The app only uses it to find positions in the original text, and copies from there. If Gemini fails, the same rules run alone. No database, login, framework or installed package.

## 6. What changed from the proposal
1. **Three rounds became two.** Client answers, the clash finder and mixed Hindi and English were planned for Round 3. They are built.
2. **Vague words affect only themselves.** The plan said any warning word in a clause blocks everything in it. Then "modern website for our bakery, ASAP" could never confirm "website for our bakery". Now "maybe", "if" and "not" affect the clause, while "modern" and "ASAP" affect only themselves. The next sentence matters only if it corrects something, such as "Actually, only staff".
3. **The basic review confirms nothing by itself.** Without the AI there is only one check, so the user must give the second yes.
4. **Some readings can no longer be clicked as answers.** While testing, one vague line reached Ready by choosing "only the pages named" when no page was named. Choices that settle nothing now need the client's own words.
5. **Confirmed now needs a plain request.** The plan only looked for warning words. A test with a deliberately wrong AI showed that 43 of 62 sentences such as "our competitor has a chatbot" got through. Now a request word must stand directly beside the phrase. Anything else is Unclear.
6. **Some decisions can be marked "Not needed".** Small jobs do not always need a care plan. It still needs the client's OK.
7. **A refusal covers only its own part of a run-on message.** Before this, "login not required" at the end refused the whole message.
8. **Long phrases are split.** The first runs with the real Gemini showed that a clear point could carry an open one into Confirmed. Each point inside a phrase is now checked alone.
9. **Six fixes after a second review.** "Done when the client is satisfied" is no longer a finish line. "We will see" no longer settles a question. One sentence can answer several questions. A first-draft date or an advance no longer clashes with the deadline or the budget. What the client already has is not listed as work. A date without a year shows the year it was read as, or the year is asked for.
10. **An answer must contain an answer.** The app used to refuse only known bad answers, so "lol" could settle a question. Now each decision lists what an answer must contain.
11. **Contradictions are caught in ten of the eleven decisions.** "I will write the text. You write the text." is now a clash. Event dates, call dates and hosting fees no longer cause false ones.
12. **Wishes outside the word lists are shown.** "Trainer profiles" or "doctors list" used to vanish in the basic review. Now they appear for the user to check.

## 7. Testing
- 45 automatic tests, all passing.
- A 41-check walk through the site in a real browser: empty and junk input, 4,000 characters, passwords, double clicks, AI down, slow or sending nonsense, a 375-pixel phone screen, and keyboard only. All passing, using a stand-in for Gemini. The full log is in `docs/BROWSER_TESTS.md`.
- 30 labelled messages and 10 mixed-language messages, labelled before any run. Word check only:

| Set | Open phrases wrongly Confirmed | Firm points Confirmed | Stated points found |
|---|---|---|---|
| 10 unseen, first run | 0 of 11 | 23 of 24 | 30 of 35 (86%, target 90%) |
| 10 unseen, after fixes | 0 of 11 | 24 of 24 | 35 of 35 |
| 10 mixed Hindi and English, first run | 0 of 10 | 18 of 18 | 26 of 28 |
| 20 used while building | 0 of 24 | 45 of 45 | 69 of 69 |

- 3,000 random plays that answer questions with junk such as "lol", "ok" and "we will see": none was accepted and none reached Ready. With real answers, all 50 test messages can reach Ready (`npm run junk`).
- 4,000 random messages: no crash, and nothing Confirmed without two yeses.
- 111 attack sentences, where a stand-in AI wrongly says "wanted" to everything:

| Attack batch | Written | Got through on first run | Now |
|---|---|---|---|
| 1 (62 sentences) | Before any fix | 43 | 0 |
| 2 (25) | After the first fix | 17 | 0 |
| 3 (25) | After the second fix | 16 | 0 of 24; one was removed because its label was wrong |

Each new batch still found holes, so more must exist. They matter only when the real AI is wrong too.

After the fixes, the unseen messages are no longer unseen, so the first run is the fair result.

### With the real Gemini, 1 January 2027

Each set ran for the first time below. All labels were written before any run. The last column is the same Gemini told only "do not assume".

| First run | Answered | Open phrases wrongly Confirmed | Firm points Confirmed | Plain prompt: open phrases in a confirmed line |
|---|---|---|---|---|
| 10 unseen | 10 | 2 of 11 | 24 of 24 | 3 of 11 |
| 10 mixed Hindi and English | 10 | 1 of 10 | 16 of 18 | 2 of 10 |
| 10 fresh, written after the first fix | 9 | 2 of 12 | 23 of 25 | 7 of 12 |
| **Together** | **29 of 30** | **5 of 33 (15%)** | **63 of 67 (94%)** | **12 of 33 (36%)** |

- Why 33 here and 36 below: in the first run, Gemini's free limit left one fresh message unanswered. It holds 3 open phrases and 1 firm point, so they are not counted. The later run has answers for all 30 messages.
- All 100 stated points in the answered messages were found.
- Every line BriefReady confirmed is the client's own words. The plain prompt gave 91 confirmed lines that are not. Some of those may be fair rewording.
- The target for open phrases was 0, and it was missed. Four of the five mistakes were one pattern: "Four pages:" followed by five names.
- In a simulation, about 98,600 single wrong AI replies to these 50 messages put no open phrase into Confirmed.

**The same 30 messages after eight fixes, real Gemini, all 30 answered:**

| Set | Open phrases wrongly Confirmed | Firm points Confirmed | Plain prompt: open phrases in a confirmed line |
|---|---|---|---|
| 10 unseen | 0 of 11 | 23 of 24 | 3 of 11 |
| 10 mixed Hindi and English | 0 of 10 | 18 of 18 | 4 of 10 |
| 10 fresh | 0 of 15 | 25 of 26 | 8 of 15 |
| **Together** | **0 of 36** | **66 of 68 (97%)** | **15 of 36 (42%)** |

- This second table shows that the fixes work. It is not a fair score, because the fixes were made for these messages. The first runs are the fair score.
- An earlier full run, before the six fixes in section 6, point 9, gave the same BriefReady scores: 0 of 36 and 66 of 68. The plain prompt had 14 of 36.
- Points 10 to 12 of section 6 came after this run. They are covered by automatic tests, and the word check gives the same scores on all 50 messages.
- These are small sets with labels by the author of the rules. They are a prototype check, not proof of reliability.
- The original first-run results are in `results/`, in the files ending `-first-run.md`. Three messages tried by hand on the live site are in `docs/LIVE_CHECK.md`.

**Not done yet:** a second person's labels, and user tests with freelancers.

## 8. Roadmap: the next three things
1. **A link for the client.** They open it, see the two websites and tap the one they meant. Why: today the freelancer copies answers by hand, and could record one the client never gave. Needs: a small database and links that expire. Finished when: an answer in the brief comes from the client's own tap.
2. **A logo template.** Why: logo requests are common and only get five general questions today. Needs: about eight decisions such as file formats, versions and rounds, written with two working designers. Finished when: a logo brief can be marked Ready.
3. **"Is this new?" check.** Paste a later message and see which requests are outside the agreed brief. Why: extra unpaid work often starts after the brief is agreed. Needs: comparing new phrases with settled decisions, using the same rules. Finished when: planted extra requests in 20 follow-up messages are all flagged.
