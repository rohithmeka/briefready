# Test messages: fresh (10)

Run on 2027-01-01T06:42:08.537Z. Labels were written before any run.

## Word check only (no AI)

Counts a phrase as Confirmed when it passes the word check, as if the user then pressed Confirm on it.

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 2 of 15 | 0 |
| Firm points Confirmed, on the right side | 26 of 26 (100%) | at least 85% |
| Stated points found, any label | 39 of 41 (95%) | at least 90% |
| Open decisions found | 99 of 101 (98%) | at least 90% |
| Most questions already answered by one message | 0 | at most 1 |

Failures:
- #5 not found: pay
- #6 confirmed but open: Three pages
- #6 confirmed but open: Home, Coaches, Fees, Gallery and Contact
- #7 not found: Booking
- #7 does not ask: features
- #9 does not ask: features

## AI and word check together (9 answered)

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 2 of 12 | 0 |
| Firm points Confirmed, on the right side | 23 of 25 (92%) | at least 85% |
| Stated points found, any label | 37 of 37 (100%) | at least 90% |
| Open decisions found | 89 of 90 (99%) | at least 90% |
| Most questions already answered by one message | 1 | at most 1 |

Failures:
- #2 asks again: page_list
- #4 not confirmed: website
- #6 confirmed but open: Three pages
- #6 confirmed but open: Home, Coaches, Fees, Gallery and Contact
- #9 not confirmed: website
- #9 does not ask: features

## Same AI, only told "do not assume"

- Confirmed lines that are not the client's exact words: 36 (some may be fair rewording; read them before drawing conclusions)
- Open phrases inside a confirmed line: 7 of 12

No answer from the AI:
- #8 gemini-3.5-flash-lite: 400 INVALID_ARGUMENT; gemini-3.5-flash-lite: 429 RESOURCE_EXHAUSTED; gemini-3.8-flash: 400 INVALID_ARGUMENT; gemini-3.8-flash: too slow; gemini-3.6-flash: 400 INVALID_ARGUMENT; gemini-3.6-flash: too slow
