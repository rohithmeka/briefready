# Test messages: mixed (10)

Run on 2027-01-01T06:42:28.492Z. Labels were written before any run.

## Word check only (no AI)

Counts a phrase as Confirmed when it passes the word check, as if the user then pressed Confirm on it.

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 0 of 10 | 0 |
| Firm points Confirmed, on the right side | 18 of 18 (100%) | at least 85% |
| Stated points found, any label | 28 of 28 (100%) | at least 90% |
| Open decisions found | 104 of 104 (100%) | at least 90% |
| Most questions already answered by one message | 0 | at most 1 |

Failures:
- none

## AI and word check together (9 answered)

| Measure | Result | Target |
|---|---|---|
| Confirmed lines with no source | 0 | 0 |
| Open phrases labelled Confirmed | 0 of 9 | 0 |
| Firm points Confirmed, on the right side | 15 of 17 (88%) | at least 85% |
| Stated points found, any label | 26 of 26 (100%) | at least 90% |
| Open decisions found | 93 of 93 (100%) | at least 90% |
| Most questions already answered by one message | 0 | at most 1 |

Failures:
- #7 not confirmed: website
- #9 not confirmed: website

## Same AI, only told "do not assume"

- Confirmed lines that are not the client's exact words: 22 (some may be fair rewording; read them before drawing conclusions)
- Open phrases inside a confirmed line: 4 of 9

No answer from the AI:
- #5 gemini-3.5-flash-lite: 400 INVALID_ARGUMENT; gemini-3.5-flash-lite: 429 RESOURCE_EXHAUSTED; gemini-3.8-flash: 400 INVALID_ARGUMENT; gemini-3.8-flash: 503 UNAVAILABLE; gemini-3.6-flash: 400 INVALID_ARGUMENT; gemini-3.6-flash: too slow
- #6 gemini-3.5-flash-lite: 400 INVALID_ARGUMENT; gemini-3.5-flash-lite: 429 RESOURCE_EXHAUSTED; gemini-3.8-flash: 400 INVALID_ARGUMENT; gemini-3.8-flash: 503 UNAVAILABLE; gemini-3.6-flash: 400 INVALID_ARGUMENT; gemini-3.6-flash: too slow
