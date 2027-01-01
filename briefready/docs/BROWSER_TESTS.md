# Browser tests: 58 of 58 passed

Written by `tests/browser/walkthrough.py` from a run on 01 January 2027, 17:39 UTC, in Chromium 159.0.8154.112.

**What this does not show:** a small program stood in for Gemini, so these results say nothing about how well the real AI marks phrases. No person took part. See `USER_TEST.md` for that.

## Bad and unusual input

| # | What was done | What should happen | Result |
|---|---|---|---|
| 1 | Press Continue with an empty box | A message says what to paste | Pass |
| 2 | Paste nonsense | A message says it is not a project request | Pass |
| 3 | Review the nonsense anyway | Nothing is settled, and the page does not break | Pass |
| 4 | Open every tab with no information | No blank page and no script error | Pass |
| 5 | Review 12,000 characters and open every tab | All tabs open | Pass |
| 6 | Paste HTML with a script inside | It is shown as text and does not run | Pass |

## Private details

| # | What was done | What should happen | Result |
|---|---|---|---|
| 7 | Paste a message with a password | Both reviews are blocked until it is removed | Pass |
| 8 | Remove the password, hide the word “shop”, and review | The AI never receives the phone number, password or hidden word | Pass |

## Bakery example, from paste to Ready

| # | What was done | What should happen | Result |
|---|---|---|---|
| 9 | Review the bakery message | 3 confirmed, 5 open (2 requested, 3 unclear), 7 missing, as in the Round 1 plan | Pass |
| 10 | The stand-in AI invents “secure payment gateway” | It appears nowhere | Pass |
| 11 | Copy the questions | Five questions, most important first | Pass |
| 12 | Answer the deadline with “soon” | Refused, with the reason | Pass |
| 13 | Answer with “31 February” | Refused: the date does not exist | Pass |
| 14 | Paste the first client reply | Core settled, 5 of 11 | Pass |
| 15 | Paste the second reply, which ends with “you decide” | 10 of 11, not ready | Pass |
| 16 | Write the builder’s choice | Still not ready | Pass |
| 17 | Record the client’s OK | Ready | Pass |
| 18 | Open Two builders | Both drawings match | Pass |
| 19 | Copy the brief | Every line has its source | Pass |

## Editing

| # | What was done | What should happen | Result |
|---|---|---|---|
| 20 | Reword a confirmed line | It becomes a builder’s note | Pass |
| 21 | Put the client’s words back | The line is Confirmed again | Pass |
| 22 | Reword the page list after Ready | The brief is no longer ready | Pass |

## When the AI has problems

| # | What was done | What should happen | Result |
|---|---|---|---|
| 23 | The AI is down, and the button is double-clicked | A basic review opens and says why | Pass |
| 24 | The AI sends nonsense, and the button is double-clicked | A basic review opens and says why | Pass |
| 25 | The AI refuses the newer request format, and the button is double-clicked | The full review opens | Pass |
| 26 | The AI takes 3 seconds, and the button is double-clicked | The full review opens | Pass |
| 27 | Open a site with no AI key | AI review is off and the page says so | Pass |
| 28 | Use the basic review there and confirm a phrase | It works without any AI | Pass |

## One vague line

| # | What was done | What should happen | Result |
|---|---|---|---|
| 29 | Only click the offered readings | Never reaches Ready | Pass |
| 30 | Give real answers | Reaches Ready | Pass |

## Suggestions to leave out

| # | What was done | What should happen | Result |
|---|---|---|---|
| 31 | Mark three decisions “Not needed” and copy | The client is asked to agree | Pass |
| 32 | Before the client agrees | Nothing is settled | Pass |
| 33 | Record one OK for all three | 3 of 11 | Pass |
| 34 | Name an extra page in an answer | It appears in both drawings | Pass |

## Projects that are not websites

| # | What was done | What should happen | Result |
|---|---|---|---|
| 35 | Review the gym logo | Five questions, no drawings | Pass |
| 36 | Review the gym logo with the AI and open every tab | Every tab opens, and “Something bold” is listed as open | Pass |

## Phone and keyboard

| # | What was done | What should happen | Result |
|---|---|---|---|
| 37 | Review on a 375-pixel screen | No sideways scrolling | Pass |
| 38 | Questions on a 375-pixel screen | No sideways scrolling | Pass |
| 39 | Two builders on a 375-pixel screen | No sideways scrolling | Pass |
| 40 | Brief on a 375-pixel screen | No sideways scrolling | Pass |
| 41 | Paste to first Confirm with the keyboard only | Every step can be reached | Pass |

## Requests that pull against each other

| # | What was done | What should happen | Result |
|---|---|---|---|
| 42 | Ask for no login, and for past orders | A possible conflict shows both sentences and the reason | Pass |
| 43 | Record which side the client chose | The point is settled and both sentences stay in the brief with the answer | Pass |
| 44 | Review a 10,300-character request for a worldwide system on a phone | 8 possible conflicts, no questions about logo or pages, and nothing wider than the screen | Pass |

## Finding the way without help

| # | What was done | What should happen | Result |
|---|---|---|---|
| 45 | Open the site for the first time | Five numbered steps, and examples to try | Pass |
| 46 | Click the phrase “ASAP” in the message | Its point opens, with the question to ask | Pass |
| 47 | Press Answer beside it | The same question opens, ready for the answer | Pass |
| 48 | Click the count “7 missing” | The missing points open | Pass |
| 49 | Press only the “What to do now” button | It leads to “Ask the client” | Pass |
| 50 | Press only the “What to do now” button | It leads to “Get the brief” | Pass |
| 51 | Click “More pages…” | It asks which pages, and settles nothing | Pass |
| 52 | Copy the second message | Only the six smaller questions, for after the first reply | Pass |
| 53 | Choose “You do, on an edit page” | The edit page joins the checklist, because it is extra work | Pass |
| 54 | Look at “Open in WhatsApp” | It holds the questions. The user picks the chat and sends them | Pass |
| 55 | Basic review of a long list | Nothing is Confirmed yet | Pass |
| 56 | Read them all and press Confirm all | Only those points are Confirmed, and the open ones stay open | Pass |
| 57 | Use the AI too often in one minute | The page says why, and opens a basic review | Pass |

## Whole run

| # | What was done | What should happen | Result |
|---|---|---|---|
| 58 | Script errors on any page | None | Pass |
